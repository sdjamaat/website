import React from "react"
import { Card, Form, Menu } from "antd"
import { Row, Col } from "react-bootstrap"
import moment from "moment"
import Layout from "../components/other/layout"
import { EditThaaliSelectionsView } from "../components/dashboard/fmb/edit-selections/edit-thaali-selections"
import SubmissionSuccess from "../components/dashboard/fmb/submit-menu/submission-success"
import ItemListDisplay from "../components/dashboard/fmb/shared/item-list-display"
import useQueryParam from "../custom-hooks/use-query-params"
import { MOCK_FAMILY_MAX_SIZE, MOCK_MENU, MOCK_SELECTIONS } from "../components/dashboard/fmb/edit-selections/mock-data"

// Dev-only preview of the edit flow with sample data (no login / Firestore).
// Pick a state with ?state=, e.g. /mock/edit-selections?state=all-locked
//   default        Mon Dec 14: this week locked, later weeks open
//   all-open       before the first cutoff
//   all-locked     after the last cutoff
//   grand          family thaali size Grand
//   quarter        family thaali size Quarter
//   save-error     saving fails
//   loading        menu still loading
//   no-menu        no menu open
//   not-submitted  family hasn't submitted this month
//   submitted      "Submit Thaali Choices" after submitting, with the edit link
const NOW: Record<string, string> = {
  "all-open": "2026-12-11T12:00:00-08:00",
  "all-locked": "2027-01-03T12:00:00-08:00",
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
  const loaded =
    state === "loading"
      ? undefined
      : state === "no-menu"
        ? null
        : { menu: MOCK_MENU, selections: state === "not-submitted" ? null : MOCK_SELECTIONS }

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
              loaded={loaded}
              familyMaxSize={FAMILY_SIZE[state] ?? MOCK_FAMILY_MAX_SIZE}
              now={moment(NOW[state] ?? "2026-12-14T15:00:00-08:00")}
              onSave={mockSave(state === "save-error")}
              onGoToSubmit={() => (window.location.search = "?state=submitted")}
            />
          )}
        </Col>
      </Row>
    </Layout>
  )
}

export default MockEditSelections
