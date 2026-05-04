import {
  Document,
  Model,
  FilterQuery,
  QueryOptions,
  UpdateQuery,
  RootFilterQuery,
  ProjectionType,
  ClientSession,
  DeleteResult,
} from 'mongoose'
import { DeleteOptions } from 'mongodb'

export class BaseRepository<T extends Document> {
  protected model: Model<T>

  constructor(model: Model<T>) {
    this.model = model
  }

  async find(
    query: FilterQuery<T> = {},
    options: QueryOptions = {},
  ): Promise<T[]> {
    return this.model.find(query, null, options).exec()
  }

  async findOne(
    query: RootFilterQuery<T> = {},
    projection: ProjectionType<T> = {},
    options: QueryOptions = {},
  ): Promise<T | null> {
    return this.model.findOne(query, projection, options).exec()
  }

  async findOneAndUpdate(
    query: RootFilterQuery<T> = {},
    update: UpdateQuery<T> = {},
    options: QueryOptions = {},
  ): Promise<T | null> {
    return this.model.findOneAndUpdate(query, update, options).exec()
  }

  async findById(id: string, options: QueryOptions = {}): Promise<T | null> {
    return this.model.findById(id, null, options).exec()
  }

  async findByIdAndUpdate(
    id: string,
    update: UpdateQuery<T> = {},
    options: QueryOptions = {},
  ): Promise<T | null> {
    return this.model.findByIdAndUpdate(id, update, options).exec()
  }

  async create(data: Partial<T>, session?: ClientSession): Promise<T> {
    if (session) {
      const [createdItem] = await this.model.create([data], { session })
      return createdItem
    }
    return this.model.create(data)
  }

  async updateById(
    id: string,
    update: UpdateQuery<T>,
    options: QueryOptions = {},
  ): Promise<T | null> {
    return this.model
      .findByIdAndUpdate(id, update, { new: true, ...options })
      .exec()
  }

  async deleteOne(
    filter: FilterQuery<T>,
    options?: DeleteOptions,
  ): Promise<DeleteResult> {
    return this.model.deleteOne(filter, options).exec()
  }

  async deleteById(id: string) {
    return this.model.findOneAndDelete({ _id: id }).exec()
  }

  async deleteMany(filter: RootFilterQuery<T>, options?: DeleteOptions) {
    return this.model.deleteMany(filter, options).exec()
  }
}
