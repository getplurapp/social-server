import { ControllerContext } from '../../types/controller'
import { VendorUserService } from '../../services/vendor/vendor.user.service'
import { VendorAuthOutcomes } from '../../constants/auth/vendor.auth.outcomes'
import { AuthedVendor } from '../../types/express'
import * as S from '../../schemas/vendor/vendor.user.schema'

export class VendorUserController {
  private readonly service = new VendorUserService()

  create = async (ctx: ControllerContext<S.CreateVendorUserBody>) => {
    const auth = ctx.req.user as AuthedVendor
    const user = await this.service.createUser(auth.vendorId, ctx.req.body)

    return ctx.res.ok({
      ...VendorAuthOutcomes.USER_CREATED,
      data: { user },
    })
  }

  list = async (ctx: ControllerContext) => {
    const auth = ctx.req.user as AuthedVendor
    const users = await this.service.listUsers(auth.vendorId)

    return ctx.res.ok({
      ...VendorAuthOutcomes.TEAM_LIST_SUCCESS,
      data: { users },
    })
  }

  update = async (
    ctx: ControllerContext<S.UpdateVendorUserBody, { userId: string }>,
  ) => {
    const auth = ctx.req.user as AuthedVendor
    const user = await this.service.updateUser(
      auth.vendorId,
      ctx.req.params.userId,
      ctx.req.body,
    )

    return ctx.res.ok({
      ...VendorAuthOutcomes.USER_UPDATED,
      data: { user },
    })
  }

  deactivate = async (ctx: ControllerContext<unknown, { userId: string }>) => {
    const auth = ctx.req.user as AuthedVendor
    await this.service.deactivateUser(auth.vendorId, ctx.req.params.userId)

    return ctx.res.ok({ ...VendorAuthOutcomes.USER_DEACTIVATED })
  }

  reactivate = async (ctx: ControllerContext<unknown, { userId: string }>) => {
    const auth = ctx.req.user as AuthedVendor
    await this.service.reactivateUser(auth.vendorId, ctx.req.params.userId)

    return ctx.res.ok({ ...VendorAuthOutcomes.USER_REACTIVATED })
  }
}
