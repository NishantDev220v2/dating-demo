interface AppleAuthorization {
  id_token: string;
  code?: string;
  state?: string;
}

interface AppleUserName {
  firstName?: string;
  lastName?: string;
}

interface AppleSignInUser {
  email?: string;
  name?: AppleUserName;
}

interface AppleSignInSuccessDetail {
  authorization: AppleAuthorization;
  user?: AppleSignInUser;
}

interface AppleSignInFailureDetail {
  error: string;
}

interface AppleIDAuth {
  init(config: {
    clientId: string;
    scope: string;
    redirectURI: string;
    state?: string;
    usePopup?: boolean;
  }): void;
  signIn(): Promise<AppleSignInSuccessDetail>;
}

interface AppleID {
  auth: AppleIDAuth;
}

interface Window {
  AppleID?: AppleID;
}
