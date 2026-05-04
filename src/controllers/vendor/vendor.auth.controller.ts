import { ControllerContext } from '../../types/controller'
import { VendorAuthService } from '../../services/vendor/vendor.auth.service'
import { VendorAuthOutcomes } from '../../constants/auth/vendor.auth.outcomes'
import { AppError } from '../../utils/appError'
import { AuthedVendor } from '../../types/express'
import * as S from '../../schemas/auth/vendor.auth.schema'

export class VendorAuthController {
  private readonly service = new VendorAuthService()

  login = async (ctx: ControllerContext<S.VendorLoginBody>) => {
    const result = await this.service.login(
      ctx.req.body.email,
      ctx.req.body.password,
      ctx.req.deviceId,
    )

    if (result.mustChangePassword) {
      return ctx.res.ok({
        ...VendorAuthOutcomes.MUST_CHANGE_PASSWORD,
        data: { userId: result.userId },
      })
    }

    return ctx.res.ok({
      ...VendorAuthOutcomes.LOGIN_SUCCESS,
      data: { user: result.user, tokens: result.tokens },
    })
  }

  setPassword = async (ctx: ControllerContext<S.VendorSetPasswordBody>) => {
    const { user, tokens } = await this.service.finalizeFirstLogin(
      ctx.req.body.userId,
      ctx.req.body.newPassword,
      ctx.req.deviceId,
    )

    return ctx.res.ok({
      ...VendorAuthOutcomes.PASSWORD_UPDATE_SUCCESS,
      data: { user, tokens },
    })
  }

  getMe = async (ctx: ControllerContext) => {
    const auth = ctx.req.user as AuthedVendor
    const user = await this.service.getVendorUserProfile(auth.id)
    const { password: _, ...userData } = user.toObject()

    return ctx.res.ok({
      ...VendorAuthOutcomes.ME_FETCH_SUCCESS,
      data: { user: userData },
    })
  }

  refresh = async (ctx: ControllerContext<S.VendorRefreshBody>) => {
    const tokens = await this.service.refresh(
      ctx.req.body.userId,
      ctx.req.body.refreshToken,
      ctx.req.deviceId,
    )

    return ctx.res.ok({
      ...VendorAuthOutcomes.TOKENS_REFRESHED,
      data: tokens,
    })
  }

  resetPassword = async (ctx: ControllerContext<S.VendorResetPasswordBody>) => {
    let demoTempPassword: string | undefined
    try {
      const result = await this.service.triggerManualReset(ctx.req.body.email)
      demoTempPassword = result.demoTempPassword
    } catch (err: unknown) {
      if (
        err instanceof AppError &&
        err.code === VendorAuthOutcomes.USER_NOT_FOUND.code
      ) {
        // Swallow to prevent email enumeration
      } else {
        throw err
      }
    }

    return ctx.res.ok({
      ...VendorAuthOutcomes.RESET_PASSWORD_SENT,
      data: demoTempPassword ? { demoTempPassword } : undefined,
    })
  }

  logout = async (ctx: ControllerContext) => {
    await this.service.logout(ctx.req.user!.id, ctx.req.deviceId)
    return ctx.res.ok({ ...VendorAuthOutcomes.LOGOUT_SUCCESS })
  }
}
