
/**
 * Generic contract for application use cases.
 *
 * TRequest: input type of the use case.
 * TResponse: output type of the use case.
 */
export interface IUseCase<TRequest, TResponse> {
  execute(request: TRequest): Promise<TResponse>;
}
