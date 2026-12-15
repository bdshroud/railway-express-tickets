import userRepository, {
  type CreateAdminUserInput,
  type CreateAdminUserOutcome,
  type PublicUser,
} from "./user.repository.ts";
import { isRole } from "./user.model.ts";

export type ChangeRoleResult =
  | { status: "updated"; user: PublicUser }
  | { status: "invalid_role" }
  | { status: "not_found" };

export type CreateUserResult =
  | { status: "created"; user: PublicUser }
  | { status: "email_exists" };

export interface UserRepositoryPort {
  listUsers: () => Promise<PublicUser[]>;
  findById: (userId: string) => Promise<PublicUser | null>;
  createUserWithRole: (
    input: CreateAdminUserInput
  ) => Promise<CreateAdminUserOutcome>;
  updateRole: (
    userId: string,
    role: import("./user.model.ts").Role
  ) => Promise<PublicUser | null>;
}

let activeRepository: UserRepositoryPort = userRepository;

export function setUserRepository(repo: UserRepositoryPort): void {
  activeRepository = repo;
}

export function resetUserRepository(): void {
  activeRepository = userRepository;
}

const listUsers = (): Promise<PublicUser[]> => activeRepository.listUsers();

const findById = (userId: string): Promise<PublicUser | null> =>
  activeRepository.findById(userId);

const createUser = (input: CreateAdminUserInput): Promise<CreateUserResult> =>
  activeRepository.createUserWithRole(input);

const changeRole = async (
  userId: string,
  role: unknown
): Promise<ChangeRoleResult> => {
  if (!isRole(role)) {
    return { status: "invalid_role" };
  }

  const user = await activeRepository.updateRole(userId, role);
  if (!user) {
    return { status: "not_found" };
  }

  return { status: "updated", user };
};

export default {
  listUsers,
  findById,
  createUser,
  changeRole,
};
