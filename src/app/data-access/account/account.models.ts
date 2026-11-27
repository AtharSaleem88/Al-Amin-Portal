// Sparedy.Models/Catalogs/ApplicationUser/SignInRequest.cs
export interface SignInRequest {
  email: string;
  password: string | null;
  rememberMe: boolean;
}

// Sparedy.Models/Catalogs/ApplicationUser/ApplicationUserDetail.cs
export interface ApplicationUserDetail {
  userId: string;
  userName: string;
  userRole: string[];
  userEmail: string;
  phoneNumber: string | null;
  accessToken: string | null;
  expires: string | null;
}
