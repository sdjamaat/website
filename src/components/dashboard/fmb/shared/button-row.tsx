import styled from "styled-components"

// Secondary button first, primary second in the markup.
// Phones: stacked, full width, primary on top. Wider screens: secondary left, primary right.
const ButtonRow = styled.div`
  display: flex;
  flex-direction: column-reverse;
  gap: 0.6rem;
  margin-top: 1rem;
  .ant-btn {
    width: 100%;
    height: 2.8rem;
    font-size: 1.2rem;
  }
  @media (min-width: 640px) {
    flex-direction: row;
    justify-content: space-between;
    .ant-btn {
      width: auto;
    }
  }
`

export default ButtonRow
