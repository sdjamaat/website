import React from "react"
import { Alert, Button, Collapse, Divider, Form, FormInstance, Input } from "antd"
import styled from "styled-components"

interface SubmissionSuccessProps {
  email: string
  otherEmailForm: FormInstance
  isResendingDefault: boolean
  isResendingOther: boolean
  onResendDefault: () => void
  onResendToOther: (values: { email: string }) => void
  onEditSelections: () => void
}

// Shown on "Submit Thaali Choices" once the family has submitted for the active menu.
const SubmissionSuccess = ({
  email,
  otherEmailForm,
  isResendingDefault,
  isResendingOther,
  onResendDefault,
  onResendToOther,
  onEditSelections,
}: SubmissionSuccessProps) => (
  <SuccessGroup>
    <SuccessAlert
      type="success"
      message={
        <>
          Your family's thaali preferences have been recorded. Check your inbox for a confirmation email.{" "}
          <a
            href="?tab=fmb-edit-selections"
            onClick={(e) => {
              e.preventDefault()
              onEditSelections()
            }}
          >
            Need to make a change? Edit your selections.
          </a>
        </>
      }
    />
    <ResendPanel>
      <ResendCollapse
        ghost
        items={[
          {
            key: "resend",
            label: (
              <ResendCollapseLabel>
                Didn't receive the email?
              </ResendCollapseLabel>
            ),
            children: (
              <ResendContents>
                <ResendDefaultRow>
                  <ResendLabel>
                    Resend to <ResendEmail>{email}</ResendEmail>
                  </ResendLabel>
                  <ResendActionButton
                    onClick={onResendDefault}
                    loading={isResendingDefault}
                    disabled={isResendingOther}
                  >
                    Resend confirmation
                  </ResendActionButton>
                </ResendDefaultRow>
                <ResendDivider plain>
                  or send to a different email
                </ResendDivider>
                <ResendForm
                  form={otherEmailForm}
                  onFinish={onResendToOther}
                  layout="vertical"
                >
                  <Form.Item
                    name="email"
                    rules={[
                      { required: true, message: "Enter an email address" },
                      { type: "email", message: "Enter a valid email address" },
                    ]}
                    style={{ marginBottom: 0, flex: 1 }}
                  >
                    <Input placeholder="name@example.com" type="email" />
                  </Form.Item>
                  <Form.Item style={{ marginBottom: 0 }}>
                    <ResendActionButton
                      type="primary"
                      htmlType="submit"
                      loading={isResendingOther}
                      disabled={isResendingDefault}
                    >
                      Send
                    </ResendActionButton>
                  </Form.Item>
                </ResendForm>
              </ResendContents>
            ),
          },
        ]}
      />
    </ResendPanel>
  </SuccessGroup>
)

const SuccessGroup = styled.div`
  margin-bottom: 1rem;
`

const SuccessAlert = styled(Alert)`
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
  border-bottom: none;
`

const ResendPanel = styled.div`
  background: #f6ffed;
  border: 1px solid #b7eb8f;
  border-top: 1px solid #d4eebf;
  border-bottom-left-radius: 8px;
  border-bottom-right-radius: 8px;
  padding: 0 0.85rem;
`

const ResendCollapse = styled(Collapse)`
  background: transparent;
  &.ant-collapse-ghost > .ant-collapse-item {
    border-bottom: none;
  }
  &.ant-collapse-ghost > .ant-collapse-item > .ant-collapse-header {
    padding: 0.6rem 0;
    color: rgba(0, 0, 0, 0.72);
    align-items: center;
  }
  &.ant-collapse-ghost
    > .ant-collapse-item
    > .ant-collapse-header
    .ant-collapse-arrow {
    font-size: 10px;
  }
  &.ant-collapse-ghost
    > .ant-collapse-item
    > .ant-collapse-content
    > .ant-collapse-content-box {
    padding: 0.25rem 0 0.85rem;
  }
`

const ResendCollapseLabel = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.9rem;
  font-weight: 500;
`

const ResendContents = styled.div`
  max-width: 560px;
  margin: 0 auto;
`

const ResendDefaultRow = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;

  @media (min-width: 640px) {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }
`

const ResendActionButton = styled(Button)`
  width: 100%;

  @media (min-width: 640px) {
    width: auto;
    min-width: 140px;
  }
`

const ResendForm = styled(Form)`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;

  @media (min-width: 640px) {
    flex-direction: row;
    align-items: flex-start;
    gap: 0.5rem;
  }
`

const ResendLabel = styled.div`
  color: rgba(0, 0, 0, 0.65);
  font-size: 1rem;
  word-break: break-all;
`

const ResendEmail = styled.span`
  color: rgba(0, 0, 0, 0.78);
  font-weight: 500;
`

const ResendDivider = styled(Divider)`
  margin: 1rem 0 0.75rem !important;
  color: rgba(0, 0, 0, 0.45) !important;
  font-size: 0.8rem !important;
  font-weight: normal !important;
  &::before,
  &::after {
    border-block-start-color: #e8e8e8 !important;
  }
`

export default SubmissionSuccess
