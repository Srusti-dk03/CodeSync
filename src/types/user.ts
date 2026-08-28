export interface IUser {
  _id?: string;
  supabaseUserId?: string;
  clerkId?: string;
  email: string;
  name: string;
  profileImage?: string;
  leetcodeUsername?: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface UserSyncResponse {
  success: boolean;
  user?: IUser;
  error?: string;
}
