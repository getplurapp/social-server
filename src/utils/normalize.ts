export class NormalizeUtils {
  static email(email: string): string {
    return email.trim().toLowerCase()
  }
  static username(username: string): string {
    return username.trim().toLowerCase()
  }
}
