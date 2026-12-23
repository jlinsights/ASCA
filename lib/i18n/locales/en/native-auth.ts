// native-auth 화면 번역 (en). 네 언어를 모으는 곳은 lib/i18n/translations/native-auth.ts 다.
const nativeAuth: Record<string, string> = {
  authNativeReturningTitle: 'Passwords from our previous website have not been transferred.',
  authNativeReturningSignup: 'Were you a member of our previous website?',
  authNativeReturningBody:
    'New to this website? Choose “Create account”. Already made a new account? Choose “Create a new password”.',
  authNativeNewPassword: 'Create a new password',
  authNativeExisting:
    'If this email already has an account, create a new password instead of signing up again.',
  authNativeArtistLink:
    'After confirming your email, contact the office with your name and art name to request a link to your artist profile. The office will verify your identity before linking it.',
  authNativeMailTitle: 'Check your email for instructions',
  authNativeMailAddress: 'Check this inbox. You can correct the address below if needed.',
  authNativeMailSubject: 'Look for an email with this subject:',
  authNativeMailOpen: 'Select the “Create a new password” button in the email.',
  authNativeMailExpiry:
    'The link works once, for 1 hour. Press the button in the email on this device, in the same internet app (browser) that shows this page.',
  authNativeSignupMail:
    'Use the confirmation button in the email to enter your artist space. Open it in the browser where you requested the email.',
  authNativeMailMissing: 'Has the email not arrived?',
  authNativeSpam: 'Also check your spam and promotions folders.',
  authNativeNaverSpam: 'Naver Mail: open the full menu (≡), then 스팸메일함 (Spam).',
  authNativeDaumSpam: 'Daum Mail: open the menu (≡), then 스팸편지함 (Spam).',
  authNativeMailWait:
    'If it has not arrived after five minutes, send it again. Resending is available after 60 seconds.',
  authNativeSendAgain: 'Send instructions again',
  authNativeChangeEmail: 'Change email address',
  authNativeMailOffice:
    'If you cannot remember your registered address or receive the email, contact the office below.',
  authNativeCaptcha: 'Complete the security check above, then try again.',
  authNativeCaptchaLoad: 'The security check did not load.',
  authNativeCaptchaRetry: 'Load it again',
  authNativeTooSoon: 'You have requested emails too often. Wait a little and try again.',
  authNativeOffice: 'Association office',
  authNativeHelp: 'Contact the association office if you need help.',
  authNativeShow: 'Show',
  authNativeHide: 'Hide',
  authNativeEmailError:
    'Check that your email includes @ and the full address, for example artist@example.com.',
  authNativePasswordRequired:
    'Enter your password. If you do not remember it, choose Create a new password.',
  authNativePasswordUpdated: 'Your new password is saved. You are signed in to your artist space.',
  authNativeNameRequired: 'Enter the name you use.',
  authNativeConsentRequired:
    'Read the Terms of Service and Privacy Policy, then check the agreement box.',
  authNativeMfaRecovery: 'Complete two-factor verification before changing your password.',
  authNativeSave: 'Save',
  authNativeEmail: 'Email',
  authNativePassword: 'Password',
  authNativeConfirm: 'Confirm password',
  authNativeName: 'Name',
  authNativeSignIn: 'Sign in',
  authNativeSignUp: 'Create account',
  authNativeForgot: 'Forgot your password?',
  authNativeRecover: 'Send password reset email',
  authNativeReset: 'Save new password',
  authNativeResetTitle: 'Reset your password',
  authNativeResetLede: 'Confirm it is you by email, then create a new password.',
  authNativeForgotTitle: 'Recover your account',
  authNativeForgotLede:
    'Enter the email used for your new website account. If you have not created an account here yet, sign up first.',
  authNativePasswordHint: 'Use at least 8 characters for a new password.',
  authNativeAgree: 'I have read and agree to the Terms of Service and Privacy Policy.',
  authNativeMembership: 'An account does not grant association membership or an artist profile.',
  authNativeBusy: 'Please wait…',
  authNativeInvalid:
    'Your email or password does not match. Passwords from our previous website cannot be used here. Create an account if you have not registered here, or choose Create a new password if you have.',
  authNativeUnavailable: 'Authentication is unavailable. Please try again later.',
  authNativeUnconfirmed: 'Please verify your email first.',
  authNativeEmailSent:
    'If the account can receive this email, we will send instructions. Check your inbox and spam folder.',
  authNativeMismatch: 'The passwords do not match.',
  authNativeCallback: 'The verification link has expired or was already used. Request a new link.',
  authNativeResend: 'Resend verification email',
  authNativeBack: 'Back to sign in',
  authNativeMfaTitle: 'Two-factor verification',
  authNativeMfaLede: 'Enter a one-time code from your authenticator app.',
  authNativeMfaEnroll: 'Set up authenticator',
  authNativeMfaCode: 'Six-digit verification code',
  authNativeMfaVerify: 'Verify',
  authNativeMfaScan: 'Scan the QR code with your authenticator app, or enter the setup key below.',
  authNativeMfaError: 'Check the code and try again.',
  authNativeDenied: 'This account does not have administrator access.',
  authNativeUnlinked:
    'No artist profile is linked. Contact the office to link your artist account.',
  authNativeSessionError: 'We could not check your sign-in status. Please try again.',
  authNativeRetry: 'Try again',
  authNativeAccount: 'My artist space',
  authNativeArchive: 'Record artwork',
  authAcProfileTitle: 'My details',
  authAcArtistTitle: 'My artist profile',
  authAcSecurityTitle: 'Account',
  authAcChangePassword: 'Change password',
  authAcAdminLink: 'Admin dashboard',
  authNativeResetStep1: 'Enter a new password of at least 8 characters.',
  authNativeResetStep2: 'Enter the same password again in the box below.',
  authNativeResetStep3: 'Press ‘Save new password’.',
  authNativeNewPasswordLabel: 'New password',
  authNativeNewPasswordConfirm: 'Enter new password again',
  authNativeResetSavedTitle: 'Your new password is saved.',
  authNativeResetSavedBody: 'Use this password the next time you sign in. You are signed in now.',
  authNativeResetContinue: 'Go to my artist space',
  authNativeResetNotSaved:
    'Your password has not changed yet. This account must complete two-factor verification before it can be saved.',
  authNativeHangulTyping:
    'Your keyboard is typing Korean letters. Press the Han/Eng key to switch to English, then type again.',
  authNativeCapsLock: 'Caps Lock is on. Passwords are case-sensitive.',
  authNativeBeforeTitle: 'How it works',
  authNativeBeforeStep1: 'Enter the email you signed up with below and press the send button.',
  authNativeBeforeStep2: 'In the email you receive, press the ‘Create a new password’ button.',
  authNativeBeforeStep3: 'On the page that opens, enter your new password twice and save it.',
  authNativeSameDevice:
    'Press the button in the email on this device, in the same internet app (browser) that shows this page now. For security, only the browser that asked for the email can open the button. For example, if you asked in Chrome on a computer, open it in Chrome on that computer; if you asked in Samsung Internet on a phone, open it in Samsung Internet on that phone.',
  authNativeMailStillWaiting:
    'If the email has not arrived yet, please check the steps below in order.',
  authNativeLatestMail:
    'If you asked for the email again, press the button in the most recent email. Buttons in earlier emails no longer work.',
  authNativeCopyLink:
    'If the button does not open in your phone’s mail app, press and hold the address at the bottom of the email to copy it, then paste it into the address bar of the browser that shows this page (Chrome, Samsung Internet, Safari and so on).',
  authNativeLinkFailedTitle: 'The link in the email did not open',
  authNativeLinkFailedBody:
    'There is no need to worry. Get a new link below and you can continue. These are the usual reasons a link does not open:',
  authNativeLinkCauseDevice:
    'The button was pressed on a different device or in a different internet app from where you asked (for example, inside a phone mail app)',
  authNativeLinkCauseTime: 'More than one hour has passed since the email arrived',
  authNativeLinkCauseUsed: 'The link was already used once',
  authNativeLinkCauseOld: 'You asked for several emails and pressed the button in an earlier one',
  authNativeLinkFailedAction: 'Get a new link',
  authNativeResetChecking: 'Checking your email confirmation. Please wait a moment.',
  authNativeResetReady: 'Your email is confirmed. Enter a new password for the account below.',
  authNativeResetAccount: 'Account to update:',
  authNativeResetNotFromMailTitle: 'This page opens only from a password recovery email',
  authNativeResetSignedInAs: 'Currently signed in as:',
  authNativeResetNotFromMailBody:
    'To keep another account’s password from being changed, a new password is saved only after you confirm by email. To change your password, request a recovery email below.',
  authNativeResetBackToAccount: 'Back to my artist space',
  authNativeResetCheckFailed:
    'We could not check your email confirmation because of a connection problem. Your password has not changed.',
  authNativeResetAccountChanged:
    'Another tab confirmed a different account, so the account to update has changed. No password was changed. Check the account shown above, then enter the new password again.',
  authNativeCodeTitle: 'Reading the email on another device?',
  authNativeCodeBody:
    'For security, the button in the email opens only in the browser that shows this page now. If you are reading the email on another device, such as a phone, or in a different internet app, do not press the button. Enter the 6-digit code from the email below instead.',
  authNativeCodeLabel: '6-digit code from the email',
  authNativeCodeSubmit: 'Confirm code',
  authNativeCodeFormat: 'Enter the 6 digits shown in the email.',
  authNativeCodeInvalid:
    'The code does not match, is more than 1 hour old, or has already been used. If you received several emails, enter the code from the latest one. If it still fails, request the email again.',
  authNativeCodeTooMany:
    'Too many attempts. Try again in a few minutes or request the email again.',
}

export default nativeAuth
