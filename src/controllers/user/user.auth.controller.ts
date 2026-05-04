import { ControllerContext } from '../../types/controller'
import { UserAuthService } from '../../services/user/user.auth.service'
import { AuthOutcomes } from '../../constants/auth/auth.outcomes'
import { AppError } from '../../utils/appError'
import * as S from '../../schemas/auth/user.auth.schema'

export class UserAuthController {
  private readonly service = new UserAuthService()

  signUp = async (ctx: ControllerContext<S.UserSignUpBody>) => {
    const p = await this.service.signUp(ctx.req.body)
    return ctx.res.created({
      ...AuthOutcomes.USER_SIGNUP_SUCCESS,
      data: { pendingUser: p },
    })
  }

  updatePhone = async (
    ctx: ControllerContext<S.UserUpdatePendingPhoneBody>,
  ) => {
    const p = await this.service.updatePendingPhone(
      ctx.req.body.pendingUserId,
      ctx.req.body.phoneNumber,
    )
    return ctx.res.ok({
      ...AuthOutcomes.USER_PHONE_UPDATED,
      data: { pendingUser: p },
    })
  }

  requestSms = async (ctx: ControllerContext<S.UserRequestSmsBody>) => {
    const { demoCode } = await this.service.sendUserSms(ctx.req.body.phoneNumber)
    return ctx.res.ok({
      ...AuthOutcomes.SMS_SEND_SUCCESS,
      data: demoCode ? { demoCode } : undefined,
    })
  }

  verify = async (ctx: ControllerContext<S.UserVerifySmsBody>) => {
    const { user, tokens } = await this.service.verifySms(
      ctx.req.body.phoneNumber,
      ctx.req.body.code,
      ctx.req.deviceId,
    )
    const { password: _, ...userData } = user.toObject()
    return ctx.res.ok({
      ...AuthOutcomes.USER_SMS_VERIFIED,
      data: { user: userData, tokens },
    })
  }

  login = async (ctx: ControllerContext<S.UserLoginBody>) => {
    const { user, tokens } = await this.service.login(
      ctx.req.body.identifier,
      ctx.req.body.password,
      ctx.req.deviceId,
    )
    const { password: _, ...userData } = user.toObject()
    return ctx.res.ok({
      ...AuthOutcomes.USER_LOGIN_SUCCESS,
      data: { user: userData, tokens },
    })
  }

  getMe = async (ctx: ControllerContext) => {
    if (!ctx.req.user?.id)
      throw AppError.Unauthorized(
        AuthOutcomes.NOT_AUTHENTICATED.code,
        AuthOutcomes.NOT_AUTHENTICATED.message,
      )
    const user = await this.service.getUserProfile(ctx.req.user.id)
    const { password: _, ...userData } = user.toObject()
    return ctx.res.ok({
      ...AuthOutcomes.USER_ME_FETCH_SUCCESS,
      data: { user: userData },
    })
  }

  refresh = async (ctx: ControllerContext<S.UserRefreshBody>) => {
    const t = await this.service.refresh(
      ctx.req.body.userId,
      ctx.req.body.refreshToken,
      ctx.req.deviceId,
    )
    return ctx.res.ok({ ...AuthOutcomes.USER_TOKENS_REFRESHED, data: t })
  }

  forgotPasswordRequest = async (
    ctx: ControllerContext<S.UserForgotPasswordRequestBody>,
  ) => {
    const result = await this.service.initiatePasswordReset(
      ctx.req.body.identifier,
    )
    const demoCode = 'demoCode' in result ? result.demoCode : undefined
    return ctx.res.ok({
      ...AuthOutcomes.USER_PASSWORD_RESET_SMS_SENT,
      data: demoCode ? { demoCode } : undefined,
    })
  }

  forgotPasswordVerify = async (
    ctx: ControllerContext<S.UserForgotPasswordVerifyBody>,
  ) => {
    const resetToken = await this.service.verifyPasswordReset(
      ctx.req.body.identifier,
      ctx.req.body.code,
      ctx.req.deviceId,
    )
    return ctx.res.ok({
      ...AuthOutcomes.USER_PASSWORD_RESET_TOKEN_ISSUED,
      data: { resetToken },
    })
  }

  forgotPasswordFinalize = async (
    ctx: ControllerContext<S.UserResetConfirmBody>,
  ) => {
    await this.service.finalizePasswordReset(
      ctx.req.body.resetToken,
      ctx.req.body.password,
      ctx.req.deviceId,
    )
    return ctx.res.ok({ ...AuthOutcomes.USER_PASSWORD_RESET_SUCCESS })
  }

  logout = async (ctx: ControllerContext) => {
    await this.service.logout(ctx.req.user!.id, ctx.req.deviceId)
    return ctx.res.ok({ ...AuthOutcomes.USER_LOGOUT_SUCCESS })
  }
}
