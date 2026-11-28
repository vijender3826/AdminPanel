import { FormField } from "@/hooks/types";

export const PRIORITY_TAG_OPTIONS = [
  // High Priority
  { label: "job_posting_failed", value: "Job Posting Failed" },
  { label: "payment_issue", value: "Payment Issue" },
  { label: "interview_no_show", value: "Interview No Show" },
  {
    label: "profile_verification_failed",
    value: "Profile Verification Failed",
  },
  { label: "account_suspended", value: "Account Suspended" },
  { label: "employer_fraud_reported", value: "Employer Fraud Reported" },
  { label: "resume_not_accessible", value: "Resume Not Accessible" },
  { label: "urgent_hiring_blocked", value: "Urgent Hiring Blocked" },
  { label: "security_issue", value: "Security Issue" },
  { label: "escalated", value: "Escalated" },

  // Medium Priority
  { label: "application_lost", value: "Application Lost" },
  {
    label: "candidate_feedback_negative",
    value: "Candidate Feedback Negative",
  },
  {
    label: "job_posting_pending_approval",
    value: "Job Posting Pending Approval",
  },
  {
    label: "interview_reschedule_requested",
    value: "Interview Reschedule Requested",
  },
  { label: "profile_incomplete", value: "Profile Incomplete" },
  { label: "inappropriate_job_listing", value: "Inappropriate Job Listing" },
  { label: "support_requested", value: "Support Requested" },
  { label: "system_slow", value: "System Slow" },
  { label: "candidate_complaint", value: "Candidate Complaint" },
  { label: "awaiting_employer_response", value: "Awaiting Employer Response" },

  // Low Priority
  {
    label: "profile_updated_successfully",
    value: "Profile Updated Successfully",
  },
  { label: "application_withdrawn", value: "Application Withdrawn" },
  {
    label: "job_posting_closed_by_employer",
    value: "Job Posting Closed By Employer",
  },
  { label: "positive_feedback", value: "Positive Feedback" },
  { label: "casual_query", value: "Casual Query" },
  { label: "promotion_applied", value: "Promotion Applied" },
  { label: "new_feature_suggestion", value: "New Feature Suggestion" },

  // Critical Priority (may overlap)
  { label: "security_issue", value: "Security Issue" },
  { label: "employer_fraud_reported", value: "Employer Fraud Reported" },
  { label: "payment_issue", value: "Payment Issue" },
  { label: "account_suspended", value: "Account Suspended" },
  { label: "resume_not_accessible", value: "Resume Not Accessible" },
];

export const agentType: FormField[] = [
  {
    type: "text",
    name: "name",
    label: "Full Name",
    placeholder: "Enter full name",
    required: true,
  },
  {
    type: "email",
    name: "email",
    label: "Email Address",
    placeholder: "Enter email address",
    required: true,
  },
  {
    name: "mobile",
    maxLength: 10,
    type: "stringNumeric",
    label: "Mobile Number",
    placeholder: "Enter 10-digit mobile number",
  },
  {
    type: "text",
    name: "department",
    label: "Department",
    placeholder: "Enter department",
  },
  {
    type: "text",
    name: "location",
    label: "Location",
    placeholder: "Enter location",
  },
  {
    type: "select",
    name: "role",
    label: "Agent Role",
    required: true,
    placeholder: "Select role",
    options: [],
  },

  {
    rows: 3,
    name: "bio",
    type: "text",
    label: "Short Bio",
    placeholder: "Write a short bio",
    maxLength: 1000,
  },

  {
    type: "password",
    name: "password",
    label: "Password",
    placeholder: "Enter password",
    required: true,
  },
  {
    type: "file",
    name: "profilePictureUrl",
    label: "Profile Picture URL",
    placeholder: "Paste image URL",
  },
  {
    type: "select",
    name: "skills",
    label: "Skills",
    isMultiple: true,
    placeholder: "Add a skills",
    options: PRIORITY_TAG_OPTIONS,
  },

  {
    type: "choose",
    name: "availability",
    label: "Available for Tickets",
  },
];
