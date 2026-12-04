const ACCOUNT_NOTICE =
  "Almost there! \"Glass AI Composer\" is free with an AI Canvas account (free, unlimited installs). Sign up at https://aicanvas.me/account/sign-up, then open the component page and copy its install command: that command includes your token. Already have an account? Sign in and do the same."

export default function AccountRequired() {
  return (
    <div style={{ padding: 24, fontFamily: 'ui-monospace, monospace', fontSize: 13, lineHeight: 1.6, color: '#9aa3af' }}>
      {ACCOUNT_NOTICE}
    </div>
  )
}
