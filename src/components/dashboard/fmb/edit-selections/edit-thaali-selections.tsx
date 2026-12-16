import React, { useContext, useEffect, useState } from "react"
import { Alert, Button, Card } from "antd"
import { ArrowLeftOutlined } from "@ant-design/icons"
import {
  arrayUnion,
  collection,
  doc,
  DocumentReference,
  getDoc,
  getDocs,
  query,
  Timestamp,
  updateDoc,
  where,
} from "firebase/firestore"
import { httpsCallable } from "firebase/functions"
import moment from "moment"
import styled from "styled-components"
import { db, functions } from "../../../../lib/firebase"
import { AuthContext } from "../../../../provider/auth-context"
import { DateContext } from "../../../../provider/date-context"
import { MenuData, ThaaliItem } from "../../../../types/typings"
import { getCutoff, getDistDate } from "../../../../utils/distribution-dates"
import CardWithHeader from "../../../other/card-with-header"
import EditSelections from "./edit-selections"

type Selections = Record<string, string>

export interface SubmittedMenu {
  key: string
  menuRef?: DocumentReference
  menu: MenuData
  selections: Selections
}

const formatItemDate = (item: ThaaliItem) => moment(item.date, "MM-DD-YYYY").format("dddd, MMMM Do YYYY")

const thaaliItems = (menu: MenuData) => menu.items.filter((item) => !item.nothaali)

const getDateRange = (menu: MenuData) => {
  const dates = thaaliItems(menu)
    .map((item) => moment(item.date, "MM-DD-YYYY"))
    .sort((a, b) => a.valueOf() - b.valueOf())
  return { start: dates[0], end: dates[dates.length - 1] }
}

// Earliest cutoff that hasn't passed yet; null once every day in the menu is locked
const getNextCutoff = (menu: MenuData, now: moment.Moment) =>
  thaaliItems(menu)
    .map((item) => getCutoff(getDistDate(item.date)))
    .filter((cutoff) => now.isBefore(cutoff))
    .sort((a, b) => a.valueOf() - b.valueOf())[0] ?? null

// Loads every menu the family submitted (this Hijri year and last) and saves edits back to it.
const EditThaaliSelections = () => {
  const { getHijriDate } = useContext(DateContext)
  const { currUser } = useContext(AuthContext)
  const [menus, setMenus] = useState<SubmittedMenu[] | undefined>(undefined)

  const findSubmittedMenus = async (): Promise<SubmittedMenu[]> => {
    const { year } = getHijriDate()
    // A menu can run past the end of its Hijri year, so check last year's menus too
    const found: SubmittedMenu[] = []
    for (const menuYear of [year - 1, year]) {
      const menusSnap = await getDocs(
        query(
          collection(db, "fmb", String(menuYear), "menus"),
          where("submissions", "array-contains", currUser.familyid)
        )
      )
      for (const menuDoc of menusSnap.docs) {
        const submissionSnap = await getDoc(doc(menuDoc.ref, "submissions", currUser.familyid))
        if (!submissionSnap.exists()) continue
        found.push({
          key: `${menuYear}/${menuDoc.id}`,
          menuRef: menuDoc.ref,
          menu: menuDoc.data() as MenuData,
          selections: submissionSnap.data().selections,
        })
      }
    }
    return found
  }

  useEffect(() => {
    findSubmittedMenus()
      .then(setMenus)
      .catch((error) => {
        console.error("Failed to load thaali selections:", error)
        setMenus([])
      })
  }, [])

  const getEmailsToSendItTo = () => {
    const emails = [currUser.email]
    if (currUser.email !== currUser.family.head.email) emails.push(currUser.family.head.email)
    return emails
  }

  const onSave = async (key: string, editedSelections: Selections) => {
    const entry = menus?.find((m) => m.key === key)
    if (!entry?.menuRef) return
    const { menuRef, menu, selections: oldSelections } = entry
    const newSelections = { ...oldSelections, ...editedSelections }
    const changedItems = thaaliItems(menu).filter((item) => newSelections[item.id] !== oldSelections[item.id])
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
    setMenus((prev) => prev?.map((m) => (m.key === key ? { ...m, selections: newSelections } : m)))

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
        itemSelections: thaaliItems(menu).map((item) => ({
          itemName: item.name,
          itemDate: formatItemDate(item),
          thaaliChoice: newSelections[item.id],
        })),
      })
    } catch (error) {
      console.error("Failed to send thaali edit email:", error)
    }
  }

  return <EditThaaliSelectionsView menus={menus} familyMaxSize={currUser.family.fmb.thaaliSize} onSave={onSave} />
}

interface EditThaaliSelectionsViewProps {
  // undefined while loading
  menus: SubmittedMenu[] | undefined
  familyMaxSize: string
  onSave: (key: string, selections: Selections) => Promise<void> | void
  now?: moment.Moment
}

// Rendering only, so every state can be previewed with sample data (see pages/mock-edit-selections).
// A menu is editable while any of its days is before its cutoff; the active menu doesn't matter.
export const EditThaaliSelectionsView = ({ menus, familyMaxSize, onSave, now }: EditThaaliSelectionsViewProps) => {
  const [openKey, setOpenKey] = useState<string | null>(null)
  const currentTime = now ?? moment()

  if (menus === undefined) {
    return (
      <CardWithHeader title="Edit Thaali Selections">
        <div>Loading...</div>
      </CardWithHeader>
    )
  }

  const editable = menus
    .map((entry) => ({ entry, range: getDateRange(entry.menu), nextCutoff: getNextCutoff(entry.menu, currentTime) }))
    .filter(({ nextCutoff }) => nextCutoff !== null)
    .sort((a, b) => a.range.start.valueOf() - b.range.start.valueOf())

  const open = editable.find(({ entry }) => entry.key === openKey)
  const formatRange = ({ start, end }: { start: moment.Moment; end: moment.Moment }) =>
    `${start.format("MMMM D, YYYY")} – ${end.format("MMMM D, YYYY")}`

  if (open) {
    return (
      <EditSelections
        key={open.entry.key}
        items={open.entry.menu.items}
        selections={open.entry.selections}
        familyMaxSize={familyMaxSize}
        onSave={(selections) => onSave(open.entry.key, selections)}
        now={now}
        header={
          <MenuHeader>
            <Button type="link" icon={<ArrowLeftOutlined />} onClick={() => setOpenKey(null)} className="back">
              All menus
            </Button>
            <div className="menu-title">
              {open.entry.menu.displayMonthName} {open.entry.menu.displayYear}
            </div>
            <div className="menu-dates">{formatRange(open.range)}</div>
          </MenuHeader>
        }
      />
    )
  }

  return (
    <CardWithHeader title="Edit Thaali Selections">
      {editable.length === 0 ? (
        <Alert
          type="info"
          showIcon
          message="There are no thaali selections you can edit right now."
          description="Changes lock every Saturday at 9:00 PM for the next Wednesday and Saturday."
        />
      ) : (
        <MenuList>
          {editable.map(({ entry, range, nextCutoff }) => (
            <Card key={entry.key} className="menu-card" bodyStyle={{ padding: "1rem" }}>
              <div className="menu-row">
                <div>
                  <div className="menu-title">
                    {entry.menu.displayMonthName} {entry.menu.displayYear}
                  </div>
                  <div className="menu-dates">{formatRange(range)}</div>
                  <div className="menu-cutoff">Next cutoff: {nextCutoff!.format("ddd, MMM D [at] h:mm A")}</div>
                </div>
                <Button type="primary" onClick={() => setOpenKey(entry.key)}>
                  Edit Selections
                </Button>
              </div>
            </Card>
          ))}
        </MenuList>
      )}
    </CardWithHeader>
  )
}

const MenuList = styled.div`
  .menu-card {
    margin-bottom: 0.8rem;
  }
  .menu-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
  }
  .menu-title {
    font-size: 1.3rem;
    font-weight: 600;
  }
  .menu-dates {
    color: gray;
  }
  .menu-cutoff {
    color: #a6a6a6;
    font-size: 0.95rem;
  }
  @media (max-width: 639px) {
    .menu-row .ant-btn {
      width: 100%;
      height: 2.8rem;
      font-size: 1.2rem;
    }
  }
`

const MenuHeader = styled.div`
  margin-bottom: 1rem;
  .back {
    padding: 0;
    margin-bottom: 0.3rem;
  }
  .menu-title {
    font-size: 1.3rem;
    font-weight: 600;
  }
  .menu-dates {
    color: gray;
  }
`

export default EditThaaliSelections
