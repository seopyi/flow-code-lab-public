export interface User { id: number; name: string; email: string; createdAt: string }
export interface UserResponse { user: User }
export interface LoginInput { email: string; password: string; remember: boolean }
export interface SignupInput { name: string; email: string; password: string; passwordConfirm: string }
