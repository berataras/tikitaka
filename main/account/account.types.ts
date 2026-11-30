import type { IPatternService } from '../../shared/pattern-service.types';

export interface IAccountDeps {
  dir: string;
  apiUrl: string;
  current: () => IPatternService;
  swap: (service: IPatternService) => void;
}
