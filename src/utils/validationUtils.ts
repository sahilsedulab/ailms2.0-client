/**
 * Validation utility functions for form fields
 */

export interface ValidationError {
  field: string;
  message: string;
}

// Email validation regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Password validation regex - at least 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char
const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

// Mobile number validation - exactly 10 digits
const MOBILE_REGEX = /^[0-9]{10}$/;

// Name validation - letters, spaces, hyphens, apostrophes
const NAME_REGEX = /^[a-zA-Z\s'-]{2,}$/;

// University/College/Department name validation
const ORG_NAME_REGEX = /^[a-zA-Z0-9\s&'-]{2,}$/;

export const validateEmail = (email: string): string | null => {
  if (!email.trim()) {
    return 'Email is required';
  }
  if (!EMAIL_REGEX.test(email)) {
    return 'Please enter a valid email address';
  }
  return null;
};

export const validatePassword = (password: string): string | null => {
  if (!password) {
    return 'Password is required';
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters';
  }
  if (!STRONG_PASSWORD_REGEX.test(password)) {
    return 'Password must contain uppercase, lowercase, number, and special character (@$!%*?&)';
  }
  return null;
};

export const validateConfirmPassword = (password: string, confirmPassword: string): string | null => {
  if (!confirmPassword) {
    return 'Please confirm your password';
  }
  if (password !== confirmPassword) {
    return 'Passwords do not match';
  }
  return null;
};

export const validateFullName = (name: string): string | null => {
  if (!name.trim()) {
    return 'Full name is required';
  }
  if (name.trim().length < 2) {
    return 'Full name must be at least 2 characters';
  }
  if (name.trim().length > 100) {
    return 'Full name must not exceed 100 characters';
  }
  if (!NAME_REGEX.test(name.trim())) {
    return 'Full name can only contain letters, spaces, hyphens, and apostrophes';
  }
  return null;
};

export const validateMobileNumber = (mobile: string): string | null => {
  if (!mobile.trim()) {
    return 'Mobile number is required';
  }
  if (!MOBILE_REGEX.test(mobile.trim())) {
    return 'Mobile number must be exactly 10 digits';
  }
  return null;
};

export const validateUniversityName = (name: string): string | null => {
  if (!name.trim()) {
    return 'University name is required';
  }
  if (name.trim().length < 2) {
    return 'University name must be at least 2 characters';
  }
  if (name.trim().length > 150) {
    return 'University name must not exceed 150 characters';
  }
  if (!ORG_NAME_REGEX.test(name.trim())) {
    return 'University name contains invalid characters';
  }
  return null;
};

export const validateCollegeName = (name: string): string | null => {
  if (!name.trim()) {
    return 'College name is required';
  }
  if (name.trim().length < 2) {
    return 'College name must be at least 2 characters';
  }
  if (name.trim().length > 150) {
    return 'College name must not exceed 150 characters';
  }
  if (!ORG_NAME_REGEX.test(name.trim())) {
    return 'College name contains invalid characters';
  }
  return null;
};

export const validateDepartmentName = (name: string): string | null => {
  if (!name.trim()) {
    return 'Department name is required';
  }
  if (name.trim().length < 2) {
    return 'Department name must be at least 2 characters';
  }
  if (name.trim().length > 150) {
    return 'Department name must not exceed 150 characters';
  }
  if (!ORG_NAME_REGEX.test(name.trim())) {
    return 'Department name contains invalid characters';
  }
  return null;
};

export const validateDropdownSelection = (value: string | undefined, fieldName: string): string | null => {
  if (!value) {
    return `Please select a ${fieldName}`;
  }
  return null;
};

export const validateYearSelection = (year: string | undefined): string | null => {
  if (!year) {
    return 'Please select a year';
  }
  return null;
};

export const validateSemesterSelection = (semester: string | undefined): string | null => {
  if (!semester) {
    return 'Please select a semester';
  }
  return null;
};

export const validateDivisionSelection = (division: string | undefined): string | null => {
  if (!division) {
    return 'Please select a division';
  }
  return null;
};
