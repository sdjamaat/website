import React, { ReactNode, useMemo, useState } from "react"
import { Alert, Button, Form, Radio, Select, Spin, Tooltip } from "antd"
import { LockOutlined } from "@ant-design/icons"
import moment from "moment"
import styled from "styled-components"
import CardWithHeader from "../../../other/card-with-header"
import CustomMessage from "../../../other/custom-message"
import { SelectToggleType, ThaaliItem } from "../../../../types/typings"
import { canSelectSize, getEffectiveMaxSize } from "../../../../utils/thaali-sizes"
import { getCutoff, getDistDate } from "../../../../utils/distribution-dates"
const { Option } = Select

const layout = {
  labelCol: { span: 24 },
  wrapperCol: { span: 24 },
}

type Selections = Record<string, string>

interface Distribution {
  distDate: string
  items: ThaaliItem[]
}

interface Week {
  cutoff: moment.Moment
  locked: boolean
  distributions: Distribution[]
}

interface EditSelectionsProps {
  items: ThaaliItem[]
  selections: Selections
  familyMaxSize: string
  onSave: (selections: Selections) => Promise<void> | void
  now?: moment.Moment
  // shown at the top of the card, e.g. which month is being edited
  header?: ReactNode
}

const formatCutoff = (cutoff: moment.Moment) => cutoff.format("dddd, MMMM Do [at] h:mm A")

// Group items by distribution date, then group distributions by the cutoff that locks them.
const buildWeeks = (items: ThaaliItem[], now: moment.Moment): Week[] => {
  const weeks = new Map<number, Week>()
  for (const item of items) {
    if (item.nothaali) continue
    const distDate = getDistDate(item.date)
    const cutoff = getCutoff(distDate)
    const key = cutoff.valueOf()
    if (!weeks.has(key)) weeks.set(key, { cutoff, locked: now.isSameOrAfter(cutoff), distributions: [] })
    const week = weeks.get(key)!
    let dist = week.distributions.find((d) => d.distDate === distDate)
    if (!dist) {
      dist = { distDate, items: [] }
      week.distributions.push(dist)
    }
    dist.items.push(item)
  }
  return [...weeks.values()].sort((a, b) => a.cutoff.valueOf() - b.cutoff.valueOf())
}

const EditSelections = ({ items, selections, familyMaxSize, onSave, now, header }: EditSelectionsProps) => {
  const [currentTime] = useState(() => now ?? moment())
  const [saved, setSaved] = useState<Selections>(selections)
  const [isSaving, setIsSaving] = useState(false)
  const [editForm] = Form.useForm()
  const draft: Selections = Form.useWatch("items", editForm) ?? saved

  const weeks = useMemo(() => buildWeeks(items, currentTime), [items, currentTime])
  const nextOpenWeek = weeks.find((w) => !w.locked)
  const editableItems = weeks.filter((w) => !w.locked).flatMap((w) => w.distributions.flatMap((d) => d.items))
  const changedCount = Object.keys(draft).filter((id) => draft[id] !== saved[id]).length

  // Same size rules as select-items.tsx
  const canSelectGivenThaaliSize = (thaaliSize: SelectToggleType, itemMaxSize?: string | null) => {
    if (thaaliSize === "No Thaali" || thaaliSize === "individual") return true
    return canSelectSize(thaaliSize, getEffectiveMaxSize(familyMaxSize, itemMaxSize))
  }

  // "Toggle size (for all items)" only changes items that are still editable
  const onSelectToggleChange = (event: any) => {
    const toggleValue = event.target.value as SelectToggleType
    if (toggleValue === "individual") return
    const newItems = { ...editForm.getFieldValue("items") }
    for (const item of editableItems) {
      if (toggleValue === "No Thaali") {
        newItems[item.id] = toggleValue
      } else {
        const itemMax = item.sizeRestrictionEnabled ? item.maxSize : undefined
        const effectiveMax = getEffectiveMaxSize(familyMaxSize, itemMax)
        newItems[item.id] = canSelectSize(toggleValue, effectiveMax) ? toggleValue : effectiveMax
      }
    }
    editForm.setFieldsValue({ items: newItems })
  }

  const onValuesChange = (changed: any) => {
    if (changed.items && editForm.getFieldValue("select-toggle") !== "individual") {
      editForm.setFieldsValue({ "select-toggle": "individual" })
    }
  }

  const onDiscard = () => editForm.setFieldsValue({ items: saved, "select-toggle": "individual" })

  const onFinish = async (formValues: { items: Selections }) => {
    setIsSaving(true)
    try {
      await onSave(formValues.items)
      setSaved(formValues.items)
      CustomMessage(
        "success",
        nextOpenWeek
          ? `Successfully saved thaali changes! You can still make changes until ${formatCutoff(nextOpenWeek.cutoff)}.`
          : "Successfully saved thaali changes!"
      )
    } catch (error) {
      console.error("Failed to save selections:", error)
      CustomMessage("error", "Could not save your changes. Please try again.")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <EditSelectionsWrapper>
      <CardWithHeader title="Edit Thaali Selections">
        {header}
        {nextOpenWeek && (
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: "1.5rem" }}
            message={`Changes lock every Saturday at 9:00 PM. Next cutoff: ${nextOpenWeek.cutoff.format("ddd, MMM D")}.`}
          />
        )}

        <Spin spinning={isSaving}>
          <Form
            {...layout}
            form={editForm}
            initialValues={{ items: saved, "select-toggle": "individual" }}
            onFinish={onFinish}
            onValuesChange={onValuesChange}
            layout="vertical"
          >
            <Form.Item name="select-toggle" label="Toggle size (for all unlocked items)">
              <Radio.Group onChange={onSelectToggleChange}>
                <Radio value="individual">Individual selection</Radio>
                {canSelectGivenThaaliSize("Grand") && <Radio value="Grand">Grand</Radio>}
                {canSelectGivenThaaliSize("Full") && <Radio value="Full">Full</Radio>}
                {canSelectGivenThaaliSize("Half") && <Radio value="Half">Half</Radio>}
                {canSelectGivenThaaliSize("Quarter") && <Radio value="Quarter">Quarter</Radio>}
                <Radio value="No Thaali">No Thaali</Radio>
              </Radio.Group>
            </Form.Item>

            {weeks.map((week, weekIndex) => (
              <div key={week.cutoff.valueOf()}>
                {week.distributions.map((dist, distIndex) => (
                  <div key={dist.distDate}>
                    <p className="dist-heading" style={{ marginTop: weekIndex + distIndex > 0 ? "2.7rem" : "1rem" }}>
                      Distribution on {moment(dist.distDate, "MM-DD-YYYY").format("dddd, MMMM Do YYYY")}
                      {week.locked && (
                        <Tooltip title="Locked. The order has been sent to the chef. Contact F&B to request a change.">
                          <span className="lock-label">
                            <LockOutlined /> Locked
                          </span>
                        </Tooltip>
                      )}
                    </p>
                    {dist.items.map((item) => {
                      const itemMax = item.sizeRestrictionEnabled ? item.maxSize : undefined
                      const changed = draft[item.id] !== saved[item.id]
                      return (
                        <div key={item.id}>
                          <div style={{ fontSize: "1.2rem", paddingBottom: ".5rem" }}>
                            {item.name}
                            {item.sizeRestrictionEnabled && item.maxSize && (
                              <span style={{ fontSize: "0.8rem", color: "#faad14", marginLeft: "0.5rem" }}>
                                (max: {item.maxSize})
                              </span>
                            )}
                            {changed && (
                              <span style={{ fontSize: "0.8rem", color: "gray", marginLeft: "0.5rem" }}>
                                (was {saved[item.id]})
                              </span>
                            )}
                          </div>
                          <Form.Item
                            name={["items", item.id]}
                            rules={[{ required: true, message: "Please input thaali size" }]}
                          >
                            <Select style={{ width: "100%" }} disabled={week.locked}>
                              {canSelectGivenThaaliSize("Grand", itemMax) && <Option value="Grand">Grand</Option>}
                              {canSelectGivenThaaliSize("Full", itemMax) && <Option value="Full">Full</Option>}
                              {canSelectGivenThaaliSize("Half", itemMax) && <Option value="Half">Half</Option>}
                              {canSelectGivenThaaliSize("Quarter", itemMax) && <Option value="Quarter">Quarter</Option>}
                              <Option value="No Thaali">No Thaali</Option>
                            </Select>
                          </Form.Item>
                        </div>
                      )
                    })}
                  </div>
                ))}
              </div>
            ))}

            <Button onClick={onDiscard} disabled={changedCount === 0} className="float-left next-btn">
              Discard Changes
            </Button>
            <Button type="primary" htmlType="submit" disabled={changedCount === 0} className="float-right next-btn">
              Save Changes{changedCount > 0 ? ` (${changedCount})` : ""}
            </Button>
            <div style={{ clear: "both" }} />
          </Form>
        </Spin>
      </CardWithHeader>
    </EditSelectionsWrapper>
  )
}

const EditSelectionsWrapper = styled.div`
  .dist-heading {
    margin-bottom: 0.5rem;
    color: #4169e1;
    font-size: 1.3rem;
  }
  .lock-label {
    font-size: 0.9rem;
    color: #a6a6a6;
    margin-left: 0.6rem;
  }
  .next-btn {
    height: 2.8rem;
    font-size: 1.2rem;
    margin-top: 1rem;
  }
`

export default EditSelections
