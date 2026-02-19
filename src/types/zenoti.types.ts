/**
 * Zenoti API Types
 *
 * Based on: https://docs.zenoti.com/reference/
 */

// ============================================
// CENTER TYPES
// ============================================
export interface ZenotiCenter {
  id: string;
  code: string;
  name: string;
  display_name?: string;
  address_info?: {
    address_1?: string;
    address_2?: string;
    city?: string;
    state_id?: number;
    country_id?: number;
    zip_code?: string;
  };
  contact_info?: {
    phone?: string;
    email?: string;
  };
  is_active?: boolean;
}

export interface ZenotiCentersResponse {
  centers: ZenotiCenter[];
  page_info?: ZenotiPaginationInfo;
  error?: ZenotiError;
}

// ============================================
// GUEST TYPES
// ============================================
export enum ZenotiGender {
  NotSpecified = -1,
  Female = 0,
  Male = 1,
  Other = 3,
}

export interface ZenotiPhoneNumber {
  country_code: number;
  number: string;
}

export interface ZenotiPersonalInfo {
  user_name?: string;
  first_name: string;
  last_name: string;
  middle_name?: string;
  email: string;
  mobile_phone?: ZenotiPhoneNumber;
  work_phone?: ZenotiPhoneNumber;
  home_phone?: ZenotiPhoneNumber;
  gender?: ZenotiGender;
  date_of_birth?: string;
  is_minor?: boolean;
}

export interface ZenotiAddressInfo {
  address_1?: string;
  address_2?: string;
  city?: string;
  state_id?: number;
  country_id?: number;
  zip_code?: string;
}

export interface ZenotiPreferences {
  receive_transactional_email?: boolean;
  receive_transactional_sms?: boolean;
  receive_marketing_email?: boolean;
  receive_marketing_sms?: boolean;
}

export interface ZenotiGuest {
  id: string;
  code?: string;
  center_id: string;
  personal_info: ZenotiPersonalInfo;
  address_info?: ZenotiAddressInfo;
  preferences?: ZenotiPreferences;
  tags?: string[];
  created_at?: string;
  updated_at?: string;
}

export interface ZenotiSearchGuestsResponse {
  guests: ZenotiGuest[];
  page_info?: ZenotiPaginationInfo;
  error?: ZenotiError;
}

// ============================================
// FORM TYPES
// ============================================
export interface ZenotiGuestFormResponse {
  data?: string;           // JSON string del form data
  guest_data?: string;     // JSON string de guest data
  is_form_submitted?: boolean;
  form_id?: string;
  is_required_filled?: boolean;
  is_reviewed?: boolean;
  error?: ZenotiError;
}

export interface ZenotiFormField {
  id?: string;
  name?: string;
  type?: string;
  label?: string;
  required?: boolean;
  options?: string[];
  [key: string]: any;
}

export interface ZenotiFormStructure {
  fields?: ZenotiFormField[];
  [key: string]: any;
}

// ============================================
// OPPORTUNITY TYPES
// ============================================
export type ZenotiOpportunityType = 'Memberships' | 'Packages' | 'Others';

export interface ZenotiOpportunity {
  id: string;
  opportunity_title: string;
  type: ZenotiOpportunityType;
  guest_id: string;
  center_id: string;
  created_by_id: string;
  description?: string;
  status?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ZenotiOpportunitiesResponse {
  opportunities: ZenotiOpportunity[];
  page_info?: ZenotiPaginationInfo;
  error?: ZenotiError;
}

export interface ZenotiCreateOpportunityRequest {
  center_id: string;
  guest_id: string;
  created_by_id: string;
  type: ZenotiOpportunityType;
  opportunity_title: string;
  description?: string;
  followup_date?: string;  // Required: ISO date string
  disposition_id?: string;
}

export interface ZenotiCreateOpportunityResponse {
  opportunity_id?: string;
  id?: string;
  success?: boolean;
  error?: ZenotiError;
}

export interface ZenotiOpportunityNoteRequest {
  note: string;
}

// ============================================
// GUEST CREATE TYPES
// ============================================
export interface ZenotiCreateGuestRequest {
  center_id: string;
  personal_info: {
    first_name: string;
    last_name: string;
    email: string;
    date_of_birth?: string;
    gender?: number;
    mobile_phone?: ZenotiPhoneNumber;
    work_phone?: ZenotiPhoneNumber;
    home_phone?: ZenotiPhoneNumber;
  };
  address_info?: ZenotiAddressInfo;
  referral?: {
    source?: string;
  };
  preferences?: ZenotiPreferences;
}

export interface ZenotiCreateGuestResponse {
  guest_id?: string;
  id?: string;
  error?: ZenotiError;
}

// ============================================
// COMMON TYPES
// ============================================
export interface ZenotiPaginationInfo {
  total: number;
  page: number;
  size: number;
}

export interface ZenotiError {
  code?: string;
  message: string;
  details?: string;
}

export interface ZenotiApiResponse<T> {
  data?: T;
  error?: ZenotiError;
  success: boolean;
}
