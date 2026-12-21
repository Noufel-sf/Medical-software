import type {
  AuthResponseDto,
  CloudDoctor,
  CurrentDoctorProfileDto,
  LoginDto,
  SignupDto,
  UpdateCloudDoctorDto,
} from "../../types";
import { cloudRequest } from "./client";

export const cloudAuthApi = {
  signup(input: SignupDto): Promise<AuthResponseDto> {
    return cloudRequest<AuthResponseDto>({
      url: "/api/auth/signup",
      method: "POST",
      data: input,
    });
  },

  login(input: LoginDto): Promise<AuthResponseDto> {
    return cloudRequest<AuthResponseDto>({
      url: "/api/auth/login",
      method: "POST",
      data: input,
    });
  },

  logout(): Promise<{ loggedOut: boolean }> {
    return cloudRequest<{ loggedOut: boolean }>({
      url: "/api/auth/logout",
      method: "POST",
    });
  },

  getMe(): Promise<CurrentDoctorProfileDto> {
    return cloudRequest<CurrentDoctorProfileDto>({
      url: "/api/auth/me",
      method: "GET",
    });
  },

  getDoctorMe(): Promise<CurrentDoctorProfileDto> {
    return cloudRequest<CurrentDoctorProfileDto>({
      url: "/api/doctors/me",
      method: "GET",
    });
  },

  updateDoctorMe(input: UpdateCloudDoctorDto): Promise<CloudDoctor> {
    return cloudRequest<CloudDoctor>({
      url: "/api/doctors/me",
      method: "PATCH",
      data: input,
    });
  },

  updateDoctorById(id: string, input: UpdateCloudDoctorDto): Promise<CloudDoctor> {
    return cloudRequest<CloudDoctor>({
      url: `/api/doctors/${encodeURIComponent(id)}`,
      method: "PATCH",
      data: input,
    });
  },

  deleteDoctorById(id: string): Promise<void> {
    return cloudRequest<void>({
      url: `/api/doctors/${encodeURIComponent(id)}`,
      method: "DELETE",
    });
  },
};
