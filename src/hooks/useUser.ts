"use client";

/**
 * useUser Hook
 *
 * Custom hook to fetch the current user's profile data with React Query.
 *
 * Requirements Reference:
 * - 8.4: THE system SHALL provide loading states and skeleton screens for all async operations
 * - 1.5: WHILE the user is logged in, THE system SHALL allow editing of any profile field at any time
 * - 1.6: THE system SHALL store user profiles persistently in the PostgreSQL database
 *
 * Features:
 * - Fetches current user profile from /api/users/me
 * - Provides loading and error states
 * - Caches user data for 5 minutes
 * - Mutations for updating profile
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/query-client";

/**
 * Education entry in user profile
 */
export interface Education {
  id: string;
  institution: string;
  degree: string;
  year: number | null;
}

/**
 * Work experience entry in user profile
 */
export interface WorkExperience {
  id: string;
  company: string;
  role: string;
  duration: string | null;
  industry: string | null;
}

/**
 * Skill in user profile
 */
export interface Skill {
  id: string;
  name: string;
}

/**
 * Raw API response type (what the server returns)
 */
interface APIUserProfile {
  id: string;
  email: string;
  name: string | null;
  linkedinUrl: string | null;
  aboutMe: string | null;
  createdAt: string;
  updatedAt: string;
  education: Education[];
  workExperience: WorkExperience[];
  skills: Skill[];
}

/**
 * Complete user profile type (normalized for frontend use)
 */
export interface UserProfile {
  id: string;
  email: string;
  name: string | null;
  linkedinUrl: string | null;
  aboutMe: string | null;
  createdAt: string;
  updatedAt: string;
  education: Education[];
  experience: WorkExperience[];
  skills: Skill[];
}

/**
 * User profile update payload
 */
export interface UpdateUserPayload {
  name?: string;
  linkedinUrl?: string | null;
  aboutMe?: string | null;
  education?: Omit<Education, "id">[];
  experience?: Omit<WorkExperience, "id">[];
  skills?: string[];
}

/**
 * Fetches the current user's profile
 */
async function fetchUserProfile(): Promise<UserProfile> {
  const profile = await api.get<APIUserProfile>("/users/me");
  // Normalize workExperience to experience for consistent frontend usage
  return {
    ...profile,
    experience: profile.workExperience,
  };
}

/**
 * Updates the current user's profile
 * 
 * This function handles all profile updates including:
 * - Basic info (name, linkedinUrl, aboutMe) via PUT /api/users/me
 * - Education (create/update/delete) via /api/users/me/education
 * - Experience (create/update/delete) via /api/users/me/experience  
 * - Skills (create/delete) via /api/users/me/skills
 */
async function updateUserProfile(data: UpdateUserPayload): Promise<UserProfile> {
  // First, update basic profile info
  const basicUpdate: { name?: string; linkedinUrl?: string | null; aboutMe?: string | null } = {};
  if (data.name !== undefined) basicUpdate.name = data.name;
  if (data.linkedinUrl !== undefined) basicUpdate.linkedinUrl = data.linkedinUrl;
  if (data.aboutMe !== undefined) basicUpdate.aboutMe = data.aboutMe;
  
  // Update basic info if there's anything to update
  if (Object.keys(basicUpdate).length > 0) {
    await api.put("/users/me", basicUpdate);
  }
  
  // Handle education updates if provided
  if (data.education !== undefined) {
    // Get current education to determine what to add/remove
    const currentEducation = await api.get<Education[]>("/users/me/education");
    
    // Delete all current education entries
    for (const edu of currentEducation) {
      await api.delete(`/users/me/education/${edu.id}`);
    }
    
    // Add all new education entries
    for (const edu of data.education) {
      await api.post("/users/me/education", {
        institution: edu.institution,
        degree: edu.degree,
        year: edu.year,
      });
    }
  }
  
  // Handle experience updates if provided
  if (data.experience !== undefined) {
    // Get current experience to determine what to add/remove
    const currentExperience = await api.get<WorkExperience[]>("/users/me/experience");
    
    // Delete all current experience entries
    for (const exp of currentExperience) {
      await api.delete(`/users/me/experience/${exp.id}`);
    }
    
    // Add all new experience entries
    for (const exp of data.experience) {
      await api.post("/users/me/experience", {
        company: exp.company,
        role: exp.role,
        duration: exp.duration,
        industry: exp.industry,
      });
    }
  }
  
  // Handle skills updates if provided
  if (data.skills !== undefined) {
    // Get current skills
    const currentSkills = await api.get<Skill[]>("/users/me/skills");
    
    // Delete all current skills
    for (const skill of currentSkills) {
      await api.delete("/users/me/skills", { skillId: skill.id });
    }
    
    // Add all new skills (if any)
    if (data.skills.length > 0) {
      await api.post("/users/me/skills", { skills: data.skills });
    }
  }
  
  // Fetch and return the updated profile
  const profile = await api.get<APIUserProfile>("/users/me");
  return {
    ...profile,
    experience: profile.workExperience,
  };
}

/**
 * useUser Hook
 *
 * Fetches and caches the current user's profile.
 *
 * @param options - Optional configuration
 * @param options.enabled - Whether to enable the query (default: true)
 *
 * @returns Object containing:
 * - data: User profile data (undefined while loading)
 * - isLoading: True while initial data is being fetched
 * - isFetching: True while any fetch is in progress
 * - error: Error object if the request failed
 * - refetch: Function to manually refetch data
 *
 * @example
 * ```tsx
 * function ProfilePage() {
 *   const { data: user, isLoading, error } = useUser();
 *
 *   if (isLoading) return <ProfileSkeleton />;
 *   if (error) return <ErrorDisplay error={error} />;
 *   if (!user) return <NotLoggedIn />;
 *
 *   return <ProfileDisplay user={user} />;
 * }
 * ```
 */
export function useUser(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.user.profile(),
    queryFn: fetchUserProfile,
    enabled: options?.enabled ?? true,
  });
}

/**
 * useUpdateUser Hook
 *
 * Mutation hook for updating the current user's profile.
 *
 * @returns Object containing:
 * - mutate: Function to trigger the update
 * - mutateAsync: Async function to trigger the update
 * - isPending: True while the mutation is in progress
 * - error: Error object if the mutation failed
 * - reset: Function to reset the mutation state
 *
 * @example
 * ```tsx
 * function ProfileForm() {
 *   const { mutate: updateUser, isPending } = useUpdateUser();
 *
 *   const handleSubmit = (data: UpdateUserPayload) => {
 *     updateUser(data, {
 *       onSuccess: () => toast.success('Profile updated!'),
 *       onError: (error) => toast.error(error.message),
 *     });
 *   };
 *
 *   return (
 *     <form onSubmit={handleSubmit}>
 *       // ... form fields
 *       <Button type="submit" disabled={isPending}>
 *         {isPending ? 'Saving...' : 'Save Profile'}
 *       </Button>
 *     </form>
 *   );
 * }
 * ```
 */
export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateUserProfile,
    onSuccess: (updatedUser) => {
      // Update the cached user data
      queryClient.setQueryData(queryKeys.user.profile(), updatedUser);
    },
    // Optionally invalidate related queries
    onSettled: () => {
      // Invalidate founders list as match scores might change with profile updates
      queryClient.invalidateQueries({ queryKey: queryKeys.founders.all });
    },
  });
}

export default useUser;
