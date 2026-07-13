import {
  Header,
  HeaderName,
  SkipToContent,
} from '@carbon/react'

export default function AppHeader() {
  return (
    <Header aria-label="IBM Quotation Manager">
      <SkipToContent />
      <HeaderName href="/" prefix="IBM">
        Quotation Manager
      </HeaderName>
    </Header>
  )
}
