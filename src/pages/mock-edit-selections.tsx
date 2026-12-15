import React from "react"
import { Card, Form, Menu } from "antd"
import { Row, Col } from "react-bootstrap"
import moment from "moment"
import Layout from "../components/other/layout"
import { EditThaaliSelectionsView } from "../components/dashboard/fmb/edit-selections/edit-thaali-selections"
import SubmissionSuccess from "../components/dashboard/fmb/submit-menu/submission-success"
import ItemListDisplay from "../components/dashboard/fmb/shared/item-list-display"
import useQueryParam from "../custom-hooks/use-query-params"
import {
  MOCK_FAMILY_MAX_SIZE,
  MOCK_MENU,
  MOCK_NEXT_MENU,
  MOCK_NEXT_SELECTIONS,
  MOCK_SELECTIONS,
} from "../components/dashboard/fmb/edit-selections/mock-data"

// Dev-only preview of the edit flow with sample data (no login / Firestore).
// Pick a state with ?state=, e.g. /mock/edit-selections?state=all-locked
// The page lists every submitted menu that still has an open day; click one to edit it.
//   default        Mon Dec 14: Rajab (this week locked) + Shabaan both editable
//   all-open       before Rajab's first cutoff
//   all-locked     Jan 3: Rajab fully locked, only Shabaan listed
//   one-menu       only Rajab submitted
//   none           every day in every menu locked
//   grand          family thaali size Grand
//   quarter        family thaali size Quarter
//   save-error     saving fails
//   loading        menus still loading
//   submitted      "Submit Thaali Choices" after submitting, with the edit link
const NOW: Record<string, string> = {
  "all-open": "2026-12-11T12:00:00-08:00",
  "all-locked": "2027-01-03T12:00:00-08:00",
  none: "2027-02-01T12:00:00-08:00",
}
const FAMILY_SIZE: Record<string, string> = { grand: "Grand", quarter: "Quarter" }

const mockSave = (fail: boolean) => () =>
  new Promise<void>((resolve, reject) =>
    setTimeout(() => (fail ? reject(new Error("mock save failure")) : resolve()), 800)
  )

const SubmittedPreview = () => {
  const [otherEmailForm] = Form.useForm()
  return (
    <Card title="Submit Thaali Choices" styles={{ header: { fontSize: "1.5rem", textAlign: "center" } }}>
      <SubmissionSuccess
        email="family@example.com"
        otherEmailForm={otherEmailForm}
        isResendingDefault={false}
        isResendingOther={false}
        onResendDefault={() => undefined}
        onResendToOther={() => undefined}
        onEditSelections={() => (window.location.search = "")}
      />
      <ItemListDisplay
        title="Selections"
        items={MOCK_MENU.items}
        selections={MOCK_SELECTIONS as any}
        submittedBy="Murtaza Ali"
      />
    </Card>
  )
}

const MockEditSelections = () => {
  const [state] = useQueryParam("state", "default")
  const rajab = { key: "1448/rajab", menu: MOCK_MENU, selections: MOCK_SELECTIONS }
  const shabaan = { key: "1448/shabaan", menu: MOCK_NEXT_MENU, selections: MOCK_NEXT_SELECTIONS }
  const menus = state === "loading" ? undefined : state === "one-menu" ? [rajab] : [rajab, shabaan]

  return (
    <Layout>
      <Row>
        <Col lg={3}>
          <div style={{ textAlign: "center", margin: "1.7rem 0" }}>
            <h2 style={{ fontSize: "1.8rem" }}>Dashboard</h2>
          </div>
          <Menu
            mode="inline"
            style={{ background: "white" }}
            defaultOpenKeys={["fmb"]}
            selectedKeys={[state === "submitted" ? "fmb-submit-choices" : "fmb-edit-selections"]}
            items={[
              { key: "profile", label: "Profile" },
              {
                key: "fmb",
                label: "Faiz-ul-Mawaid il-Burhaniyah",
                children: [
                  { key: "fmb-calendar", label: "Menu Calendar" },
                  { key: "fmb-submit-choices", label: "Submit Thaali Choices" },
                  { key: "fmb-edit-selections", label: "Edit Thaali Selections" },
                  { key: "fmb-view-selections", label: "View Selections" },
                ],
              },
            ]}
          />
        </Col>
        <Col lg={9} style={{ marginTop: "1.7rem" }}>
          {state === "submitted" ? (
            <SubmittedPreview />
          ) : (
            <EditThaaliSelectionsView
              menus={menus}
              familyMaxSize={FAMILY_SIZE[state] ?? MOCK_FAMILY_MAX_SIZE}
              now={moment(NOW[state] ?? "2026-12-14T15:00:00-08:00")}
              onSave={mockSave(state === "save-error")}
            />
          )}
        </Col>
      </Row>
    </Layout>
  )
}

export default MockEditSelections
