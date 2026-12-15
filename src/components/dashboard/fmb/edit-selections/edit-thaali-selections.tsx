import React, { useContext, useEffect, useState } from "react"
import { Alert, Button } from "antd"
import { arrayUnion, doc, DocumentReference, getDoc, Timestamp, updateDoc } from "firebase/firestore"
import { httpsCallable } from "firebase/functions"
import moment from "moment"
import { db, functions } from "../../../../lib/firebase"
import { AuthContext } from "../../../../provider/auth-context"
import { DateContext } from "../../../../provider/date-context"
import { MenuData, ThaaliItem } from "../../../../types/typings"
import CardWithHeader from "../../../other/card-with-header"
import EditSelections from "./edit-selections"

type Selections = Record<string, string>

interface LoadedMenu {
  menuRef: DocumentReference
  menu: MenuData
  selections: Selections | null
}

const formatItemDate = (item: ThaaliItem) => moment(item.date, "MM-DD-YYYY").format("dddd, MMMM Do YYYY")

interface EditThaaliSelectionsProps {
  onGoToSubmit: () => void
}

// Loads the family's submission for the active (or last active) menu and saves edits back to it.
const EditThaaliSelections = ({ onGoToSubmit }: EditThaaliSelectionsProps) => {
  const { getHijriDate } = useContext(DateContext)
  const { currUser } = useContext(AuthContext)
  const [loaded, setLoaded] = useState<LoadedMenu | null | undefined>(undefined)

  const findMenu = async (): Promise<LoadedMenu | null> => {
    const hijri = getHijriDate()
    // During Moharram the active menu may still belong to the previous database year
    const years = hijri.month === 0 ? [hijri.year, hijri.databaseYear] : [hijri.databaseYear]
    for (const year of years) {
      const yearSnap = await getDoc(doc(db, "fmb", String(year)))
      if (!yearSnap.exists()) continue
      const monthKey = yearSnap.data().activeMenu || yearSnap.data().lastActiveMenu
      if (!monthKey) continue
      const menuRef = doc(db, "fmb", String(year), "menus", monthKey)
      const menuSnap = await getDoc(menuRef)
      if (!menuSnap.exists()) continue
      const submissionSnap = await getDoc(doc(menuRef, "submissions", currUser.familyid))
      return {
        menuRef,
        menu: menuSnap.data() as MenuData,
        selections: submissionSnap.exists() ? submissionSnap.data().selections : null,
      }
    }
    return null
  }

  useEffect(() => {
    findMenu()
      .then(setLoaded)
      .catch((error) => {
        console.error("Failed to load thaali selections:", error)
        setLoaded(null)
      })
  }, [])

  const getEmailsToSendItTo = () => {
    const emails = [currUser.email]
    if (currUser.email !== currUser.family.head.email) emails.push(currUser.family.head.email)
    return emails
  }

  const onSave = async (editedSelections: Selections) => {
    if (!loaded?.selections) return
    const { menuRef, menu, selections: oldSelections } = loaded
    const newSelections = { ...oldSelections, ...editedSelections }
    const changedItems = menu.items.filter((item) => !item.nothaali && newSelections[item.id] !== oldSelections[item.id])
    if (changedItems.length === 0) return

    const editedBy = { firstname: currUser.firstname, lastname: currUser.lastname, uid: currUser.uid }
    await updateDoc(doc(menuRef, "submissions", currUser.familyid), {
      selections: newSelections,
      lastEditedBy: editedBy,
      lastEditedAt: Timestamp.now(),
      editHistory: arrayUnion({
        editedBy,
        editedAt: Timestamp.now(),
        changes: changedItems.map((item) => ({
          itemId: item.id,
          previousChoice: oldSelections[item.id] ?? null,
          newChoice: newSelections[item.id],
        })),
      }),
    })
    setLoaded({ ...loaded, selections: newSelections })

    // The edit is saved even if the email fails
    try {
      const sendEmailAfterThaaliEdit = httpsCallable(functions, "sendEmailAfterThaaliEdit")
      await sendEmailAfterThaaliEdit({
        userEmails: getEmailsToSendItTo(),
        familyDisplayName: currUser.family.displayname,
        hijriMonthName: menu.displayMonthName,
        hijriYear: menu.displayYear,
        editedBy: `${currUser.firstname} ${currUser.lastname}`,
        changes: changedItems.map((item) => ({
          itemName: item.name,
          itemDate: formatItemDate(item),
          previousChoice: oldSelections[item.id] ?? "Not set",
          newChoice: newSelections[item.id],
        })),
        itemSelections: menu.items
          .filter((item) => !item.nothaali)
          .map((item) => ({
            itemName: item.name,
            itemDate: formatItemDate(item),
            thaaliChoice: newSelections[item.id],
          })),
      })
    } catch (error) {
      console.error("Failed to send thaali edit email:", error)
    }
  }

  return (
    <EditThaaliSelectionsView
      loaded={loaded}
      familyMaxSize={currUser.family.fmb.thaaliSize}
      onSave={onSave}
      onGoToSubmit={onGoToSubmit}
    />
  )
}

interface EditThaaliSelectionsViewProps {
  // undefined while loading, null when no menu is open
  loaded: Pick<LoadedMenu, "menu" | "selections"> | null | undefined
  familyMaxSize: string
  onSave: (selections: Selections) => Promise<void> | void
  onGoToSubmit: () => void
  now?: moment.Moment
}

// Rendering only, so every state can be previewed with sample data (see pages/mock-edit-selections).
export const EditThaaliSelectionsView = ({
  loaded,
  familyMaxSize,
  onSave,
  onGoToSubmit,
  now,
}: EditThaaliSelectionsViewProps) => {
  if (loaded === undefined) {
    return (
      <CardWithHeader title="Edit Thaali Selections">
        <div>Loading...</div>
      </CardWithHeader>
    )
  }

  if (loaded === null || loaded.selections === null) {
    return (
      <CardWithHeader title="Edit Thaali Selections">
        <Alert
          type="warning"
          message={
            loaded === null
              ? "There is no menu open right now."
              : `Your family hasn't submitted thaali choices for ${loaded.menu.displayMonthName} yet.`
          }
          action={
            loaded !== null && (
              <Button size="small" onClick={onGoToSubmit}>
                Submit Thaali Choices
              </Button>
            )
          }
        />
      </CardWithHeader>
    )
  }

  return (
    <EditSelections
      items={loaded.menu.items}
      selections={loaded.selections}
      familyMaxSize={familyMaxSize}
      onSave={onSave}
      now={now}
    />
  )
}

export default EditThaaliSelections
