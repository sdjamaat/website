import React from "react"
import { Menu } from "antd"
import { Row, Col } from "react-bootstrap"
import moment from "moment"
import Layout from "../components/other/layout"
import EditSelections from "../components/dashboard/fmb/edit-selections/edit-selections"
import {
  MOCK_FAMILY_MAX_SIZE,
  MOCK_ITEMS,
  MOCK_SELECTIONS,
} from "../components/dashboard/fmb/edit-selections/mock-data"

// Dev-only preview of the Edit Thaali Selections page with mock data (no login / Firestore).
// Mirrors the dashboard layout so it can be reviewed in context.
const MockEditSelections = () => (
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
          selectedKeys={["fmb-edit-selections"]}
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
        <EditSelections
          items={MOCK_ITEMS}
          selections={MOCK_SELECTIONS}
          familyMaxSize={MOCK_FAMILY_MAX_SIZE}
          now={moment("2026-12-14T15:00:00-08:00")}
          onSave={(selections) => {
            console.log("[mock] save", selections)
            return new Promise((resolve) => setTimeout(resolve, 500))
          }}
        />
      </Col>
    </Row>
  </Layout>
)

export default MockEditSelections
