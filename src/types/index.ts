import { Request } from 'express'

export type TypedRequestBody<Body> = Request<{}, any, Body>
