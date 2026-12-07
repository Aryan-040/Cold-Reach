/**
 * CV Parser Service
 *
 * Extracts structured data from PDF and DOCX files for user profile creation.
 *
 * Requirements Reference:
 * - 1.1: WHEN the user uploads a PDF or DOCX file, THE system SHALL extract and
 *        display: full name, email, education history, work experience, skills,
 *        and interests within 10 seconds.
 *
 * Libraries Used:
 * - pdf-parse: Extract text from PDF files
 * - mammoth: Extract text from DOCX files
 * - Custom regex patterns: Extract structured data from raw text
 */

import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";

/**
 * Supported MIME types for CV uploads
 */
export const SUPPORTED_MIME_TYPES = {
  PDF: "application/pdf",
  DOCX: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
} as const;

export type SupportedMimeType = (typeof SUPPORTED_MIME_TYPES)[keyof typeof SUPPORTED_MIME_TYPES];

/**
 * Maximum file size for CV uploads (5MB)
 */
export const MAX_FILE_SIZE = 5 * 1024 * 1024;

/**
 * Education entry extracted from CV
 */
export interface EducationEntry {
  institution: string;
  degree: string;
  year: number | null;
}

/**
 * Work experience entry extracted from CV
 */
export interface ExperienceEntry {
  company: string;
  role: string;
  duration: string | null;
}

/**
 * Complete parsed CV structure matching design document interface
 */
export interface ParsedCV {
  name: string | null;
  email: string | null;
  phone: string | null;
  linkedinUrl: string | null;
  education: EducationEntry[];
  experience: ExperienceEntry[];
  skills: string[];
  interests: string[];
  rawText: string;
}

/**
 * Result of CV parsing operation
 */
export interface CVParseResult {
  success: boolean;
  data: ParsedCV | null;
  error?: {
    code: string;
    message: string;
  };
  warnings: string[];
}

/**
 * Error codes for CV parsing
 */
export const CV_PARSE_ERROR_CODES = {
  UNSUPPORTED_FILE_TYPE: "UNSUPPORTED_FILE_TYPE",
  FILE_TOO_LARGE: "FILE_TOO_LARGE",
  EXTRACTION_FAILED: "EXTRACTION_FAILED",
  EMPTY_CONTENT: "EMPTY_CONTENT",
} as const;

// ============================================================================
// REGEX PATTERNS FOR DATA EXTRACTION
// ============================================================================

/**
 * Email pattern - matches common email formats
 */
const EMAIL_PATTERN = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/gi;

/**
 * Phone pattern - matches various phone formats including Indian mobile numbers
 */
const PHONE_PATTERN =
  /(?:\+91[-\s]?)?(?:\d{10}|\d{5}[-\s]?\d{5}|\d{4}[-\s]?\d{3}[-\s]?\d{3}|\(\d{3}\)\s?\d{3}[-\s]?\d{4})/g;

/**
 * LinkedIn URL pattern
 */
const LINKEDIN_PATTERN = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[\w-]+\/?/gi;

/**
 * Year pattern (1990-2030)
 */
const YEAR_PATTERN = /\b(19[9]\d|20[0-3]\d)\b/g;

/**
 * Common degree patterns for education extraction
 */
const DEGREE_PATTERNS = [
  // Full degree names
  /\b(?:Bachelor(?:'s)?|B\.?S\.?|B\.?A\.?|B\.?Tech\.?|B\.?E\.?|B\.?Com\.?|B\.?Sc\.?)\s*(?:of|in)?\s*[\w\s]+/gi,
  /\b(?:Master(?:'s)?|M\.?S\.?|M\.?A\.?|M\.?Tech\.?|M\.?E\.?|M\.?Com\.?|M\.?Sc\.?|MBA|M\.?B\.?A\.?)\s*(?:of|in)?\s*[\w\s]+/gi,
  /\b(?:Ph\.?D\.?|Doctor(?:ate)?|D\.?Phil\.?)\s*(?:of|in)?\s*[\w\s]+/gi,
  /\bMCA\b/gi,
  /\bBCA\b/gi,
  // Diploma
  /\b(?:Diploma|Dip\.?)\s+(?:in\s+)?[\w\s]+/gi,
  // Certificate
  /\bCertificate\s+(?:in\s+)?[\w\s]+/gi,
];

/**
 * Common Indian universities and colleges
 */
const INDIAN_INSTITUTIONS = [
  "IIT",
  "Indian Institute of Technology",
  "IIM",
  "Indian Institute of Management",
  "NIT",
  "National Institute of Technology",
  "BITS",
  "Birla Institute of Technology",
  "Delhi University",
  "Mumbai University",
  "Anna University",
  "VIT",
  "SRM",
  "Manipal",
  "Amity",
  "IIIT",
  "NSIT",
  "DTU",
  "VJTI",
  "College of Engineering",
  "Institute of Technology",
  "University",
  "College",
  "School of",
  "Academy",
];

/**
 * Common role/title keywords for experience extraction
 */
const ROLE_KEYWORDS = [
  "Engineer",
  "Developer",
  "Manager",
  "Lead",
  "Head",
  "Director",
  "Executive",
  "Analyst",
  "Consultant",
  "Designer",
  "Architect",
  "Specialist",
  "Associate",
  "Senior",
  "Junior",
  "Intern",
  "Trainee",
  "Officer",
  "Coordinator",
  "Administrator",
  "Founder",
  "Co-founder",
  "CEO",
  "CTO",
  "CFO",
  "VP",
  "President",
];

/**
 * Duration patterns for work experience
 */
const DURATION_PATTERNS = [
  // "Jan 2020 - Present" or "January 2020 - Dec 2023"
  /(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s*'?\d{2,4}\s*[-–—to]+\s*(?:Present|Current|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s*'?\d{2,4})/gi,
  // "2020 - Present" or "2020 - 2023"
  /\b(19\d{2}|20[0-3]\d)\s*[-–—to]+\s*(?:Present|Current|\d{4})\b/gi,
  // "(2 years)" or "(3+ years)"
  /\(\s*\d+\+?\s*(?:year|yr|month|mo)s?\s*\)/gi,
];

/**
 * Common skill keywords to look for
 */
const SKILL_KEYWORDS = [
  // Programming Languages
  "JavaScript",
  "TypeScript",
  "Python",
  "Java",
  "C++",
  "C#",
  "Go",
  "Rust",
  "Ruby",
  "PHP",
  "Swift",
  "Kotlin",
  "Scala",
  "R",
  "MATLAB",
  "SQL",
  "HTML",
  "CSS",
  "Shell",
  "Bash",
  // Frameworks & Libraries
  "React",
  "Angular",
  "Vue",
  "Next.js",
  "Node.js",
  "Express",
  "Django",
  "Flask",
  "Spring",
  "Laravel",
  "Rails",
  "FastAPI",
  "Nest.js",
  "GraphQL",
  "REST",
  // Databases
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "Redis",
  "Elasticsearch",
  "DynamoDB",
  "Firebase",
  "SQLite",
  "Oracle",
  "Cassandra",
  // Cloud & DevOps
  "AWS",
  "Azure",
  "GCP",
  "Docker",
  "Kubernetes",
  "Jenkins",
  "GitHub Actions",
  "CI/CD",
  "Terraform",
  "Ansible",
  "Linux",
  // Tools & Methodologies
  "Git",
  "Agile",
  "Scrum",
  "Jira",
  "Figma",
  "Sketch",
  "Photoshop",
  "Illustrator",
  // Data & ML
  "Machine Learning",
  "Deep Learning",
  "TensorFlow",
  "PyTorch",
  "Pandas",
  "NumPy",
  "Scikit-learn",
  "Data Analysis",
  "Data Science",
  "AI",
  "NLP",
  // Soft Skills
  "Leadership",
  "Communication",
  "Problem Solving",
  "Teamwork",
  "Project Management",
  "Product Management",
];

/**
 * Interest/hobby keywords
 */
const INTEREST_KEYWORDS = [
  "Reading",
  "Writing",
  "Blogging",
  "Photography",
  "Traveling",
  "Music",
  "Sports",
  "Fitness",
  "Gaming",
  "Cooking",
  "Art",
  "Design",
  "Volunteering",
  "Teaching",
  "Mentoring",
  "Open Source",
  "Hackathons",
  "Startups",
  "Entrepreneurship",
  "Innovation",
  "Research",
  "Public Speaking",
  "Networking",
];

// ============================================================================
// MAIN PARSING FUNCTIONS
// ============================================================================

/**
 * Parse a CV file (PDF or DOCX) and extract structured data
 *
 * @param buffer - File content as Buffer
 * @param mimeType - MIME type of the file
 * @returns CVParseResult with extracted data or error
 *
 * @example
 * ```ts
 * const result = await parseCV(fileBuffer, 'application/pdf');
 * if (result.success) {
 *   console.log(result.data);
 * }
 * ```
 */
export async function parseCV(
  buffer: Buffer,
  mimeType: string
): Promise<CVParseResult> {
  const warnings: string[] = [];

  // Validate file size
  if (buffer.length > MAX_FILE_SIZE) {
    return {
      success: false,
      data: null,
      error: {
        code: CV_PARSE_ERROR_CODES.FILE_TOO_LARGE,
        message: `File size exceeds maximum allowed size of ${MAX_FILE_SIZE / 1024 / 1024}MB`,
      },
      warnings: [],
    };
  }

  // Extract raw text based on file type
  let rawText: string;

  try {
    if (mimeType === SUPPORTED_MIME_TYPES.PDF) {
      rawText = await extractTextFromPDF(buffer);
    } else if (mimeType === SUPPORTED_MIME_TYPES.DOCX) {
      rawText = await extractTextFromDOCX(buffer);
    } else {
      return {
        success: false,
        data: null,
        error: {
          code: CV_PARSE_ERROR_CODES.UNSUPPORTED_FILE_TYPE,
          message: `Unsupported file type: ${mimeType}. Only PDF and DOCX files are supported.`,
        },
        warnings: [],
      };
    }
  } catch (error) {
    return {
      success: false,
      data: null,
      error: {
        code: CV_PARSE_ERROR_CODES.EXTRACTION_FAILED,
        message: `Failed to extract text from file: ${error instanceof Error ? error.message : "Unknown error"}`,
      },
      warnings: [],
    };
  }

  // Check if we extracted any content
  if (!rawText || rawText.trim().length === 0) {
    return {
      success: false,
      data: null,
      error: {
        code: CV_PARSE_ERROR_CODES.EMPTY_CONTENT,
        message: "No text content could be extracted from the file",
      },
      warnings: [],
    };
  }

  // Extract structured data
  const parsedData = extractStructuredData(rawText, warnings);

  return {
    success: true,
    data: parsedData,
    warnings,
  };
}

/**
 * Extract text content from a PDF file
 */
async function extractTextFromPDF(buffer: Buffer): Promise<string> {
  const parser = new PDFParse({ data: buffer });
  const result = await parser.getText();
  await parser.destroy();
  return result.text;
}

/**
 * Extract text content from a DOCX file
 */
async function extractTextFromDOCX(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

/**
 * Extract structured data from raw CV text
 */
function extractStructuredData(text: string, warnings: string[]): ParsedCV {
  // Normalize text for processing
  const normalizedText = normalizeText(text);
  const lines = normalizedText.split("\n").map((line) => line.trim());

  // Extract each field
  const name = extractName(lines);
  const email = extractEmail(normalizedText);
  const phone = extractPhone(normalizedText);
  const linkedinUrl = extractLinkedIn(normalizedText);
  const education = extractEducation(normalizedText, lines);
  const experience = extractExperience(normalizedText, lines);
  const skills = extractSkills(normalizedText);
  const interests = extractInterests(normalizedText);

  // Add warnings for missing fields
  if (!name) warnings.push("Could not extract name from CV");
  if (!email) warnings.push("Could not extract email from CV");
  if (education.length === 0) warnings.push("Could not extract education from CV");
  if (experience.length === 0) warnings.push("Could not extract work experience from CV");
  if (skills.length === 0) warnings.push("Could not extract skills from CV");

  return {
    name,
    email,
    phone,
    linkedinUrl,
    education,
    experience,
    skills,
    interests,
    rawText: text,
  };
}

/**
 * Normalize text for consistent processing
 */
function normalizeText(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\t/g, " ")
    .replace(/[ ]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n");
}

/**
 * Extract name from CV (usually at the top)
 */
function extractName(lines: string[]): string | null {
  // Name is typically in the first few lines
  for (let i = 0; i < Math.min(5, lines.length); i++) {
    const line = lines[i].trim();

    // Skip empty lines and common headers
    if (!line || line.length < 2) continue;
    if (/^(resume|curriculum vitae|cv|profile|about)$/i.test(line)) continue;

    // Skip if it looks like contact info
    if (EMAIL_PATTERN.test(line)) continue;
    if (PHONE_PATTERN.test(line)) continue;
    if (LINKEDIN_PATTERN.test(line)) continue;

    // Skip if it's too long (probably not a name)
    if (line.length > 50) continue;

    // Check if it looks like a name (mostly alphabetic, possibly with spaces)
    const cleanLine = line.replace(/[,.\-']/g, "");
    if (/^[A-Za-z\s]+$/.test(cleanLine) && cleanLine.split(/\s+/).length <= 5) {
      // Capitalize properly
      return line
        .split(/\s+/)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(" ");
    }
  }

  return null;
}

/**
 * Extract email address
 */
function extractEmail(text: string): string | null {
  const matches = text.match(EMAIL_PATTERN);
  return matches ? matches[0].toLowerCase() : null;
}

/**
 * Extract phone number
 */
function extractPhone(text: string): string | null {
  const matches = text.match(PHONE_PATTERN);
  return matches ? matches[0].replace(/\s+/g, "") : null;
}

/**
 * Extract LinkedIn URL
 */
function extractLinkedIn(text: string): string | null {
  const matches = text.match(LINKEDIN_PATTERN);
  if (matches) {
    let url = matches[0];
    if (!url.startsWith("http")) {
      url = "https://" + url;
    }
    return url;
  }
  return null;
}

/**
 * Extract education entries
 */
function extractEducation(text: string, lines: string[]): EducationEntry[] {
  const education: EducationEntry[] = [];
  const addedInstitutions = new Set<string>();

  // Find education section
  const educationSectionIndex = lines.findIndex((line) =>
    /^(education|academic|qualification|study|studies)/i.test(line.trim())
  );

  // Process lines in education section or entire text
  const startIndex = educationSectionIndex >= 0 ? educationSectionIndex : 0;
  const endIndex = findNextSectionIndex(lines, startIndex + 1);

  for (let i = startIndex; i < endIndex && i < lines.length; i++) {
    const line = lines[i];

    // Look for institution names
    for (const inst of INDIAN_INSTITUTIONS) {
      const instRegex = new RegExp(`\\b${inst}\\b`, "i");
      if (instRegex.test(line)) {
        const institution = extractInstitutionName(line, inst);
        const normalizedInst = institution.toLowerCase();

        if (!addedInstitutions.has(normalizedInst)) {
          addedInstitutions.add(normalizedInst);

          // Look for degree in same line or nearby lines
          const degree = extractDegreeFromContext(lines, i);
          const year = extractYearFromContext(lines, i);

          education.push({
            institution,
            degree: degree || "Degree not specified",
            year,
          });
        }
      }
    }

    // Also look for degree patterns that might reveal education
    for (const pattern of DEGREE_PATTERNS) {
      const matches = line.match(pattern);
      if (matches && education.length < 5) {
        const degree = matches[0].trim();
        const institution = extractNearbyInstitution(lines, i);

        if (institution && !addedInstitutions.has(institution.toLowerCase())) {
          addedInstitutions.add(institution.toLowerCase());
          const year = extractYearFromContext(lines, i);

          education.push({
            institution,
            degree,
            year,
          });
        }
      }
    }
  }

  // If no education found through section parsing, try pattern matching on full text
  if (education.length === 0) {
    for (const pattern of DEGREE_PATTERNS) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches.slice(0, 3)) {
          const years = match.match(YEAR_PATTERN);
          education.push({
            institution: "Institution not specified",
            degree: match.trim(),
            year: years ? parseInt(years[years.length - 1]) : null,
          });
        }
      }
    }
  }

  return education.slice(0, 5); // Limit to 5 entries
}

/**
 * Extract institution name from a line
 */
function extractInstitutionName(line: string, matchedKeyword: string): string {
  // Try to get more context around the keyword
  const keywordIndex = line.toLowerCase().indexOf(matchedKeyword.toLowerCase());

  if (keywordIndex >= 0) {
    // Extract a reasonable portion around the keyword
    const start = Math.max(0, keywordIndex - 20);
    const end = Math.min(line.length, keywordIndex + matchedKeyword.length + 50);
    let extracted = line.slice(start, end).trim();

    // Clean up
    extracted = extracted.replace(/^[,\-–—|:]+/, "").trim();
    extracted = extracted.replace(/[,\-–—|:]+$/, "").trim();

    // Limit length
    if (extracted.length > 60) {
      extracted = extracted.slice(0, 60);
      const lastSpace = extracted.lastIndexOf(" ");
      if (lastSpace > 30) {
        extracted = extracted.slice(0, lastSpace);
      }
    }

    return extracted || matchedKeyword;
  }

  return matchedKeyword;
}

/**
 * Extract degree from context around a line
 */
function extractDegreeFromContext(lines: string[], index: number): string | null {
  // Check current line and nearby lines
  for (let i = Math.max(0, index - 1); i <= Math.min(lines.length - 1, index + 2); i++) {
    for (const pattern of DEGREE_PATTERNS) {
      const matches = lines[i].match(pattern);
      if (matches) {
        return matches[0].trim();
      }
    }
  }
  return null;
}

/**
 * Extract year from context around a line
 */
function extractYearFromContext(lines: string[], index: number): number | null {
  for (let i = Math.max(0, index - 1); i <= Math.min(lines.length - 1, index + 2); i++) {
    const years = lines[i].match(YEAR_PATTERN);
    if (years) {
      // Return the last year (usually graduation year)
      const year = parseInt(years[years.length - 1]);
      if (year >= 1990 && year <= 2030) {
        return year;
      }
    }
  }
  return null;
}

/**
 * Extract nearby institution name
 */
function extractNearbyInstitution(lines: string[], index: number): string | null {
  for (let i = Math.max(0, index - 2); i <= Math.min(lines.length - 1, index + 2); i++) {
    for (const inst of INDIAN_INSTITUTIONS) {
      if (new RegExp(`\\b${inst}\\b`, "i").test(lines[i])) {
        return extractInstitutionName(lines[i], inst);
      }
    }
  }
  return null;
}

/**
 * Find the index of the next section header
 */
function findNextSectionIndex(lines: string[], startIndex: number): number {
  const sectionHeaders =
    /^(experience|work|employment|professional|skills|technical|projects|certifications|awards|achievements|interests|hobbies|references|summary|objective)/i;

  for (let i = startIndex; i < lines.length; i++) {
    if (sectionHeaders.test(lines[i].trim())) {
      return i;
    }
  }

  return lines.length;
}

/**
 * Extract work experience entries
 */
function extractExperience(text: string, lines: string[]): ExperienceEntry[] {
  const experience: ExperienceEntry[] = [];
  const addedCompanies = new Set<string>();

  // Find experience section
  const expSectionIndex = lines.findIndex((line) =>
    /^(experience|work|employment|professional|career)/i.test(line.trim())
  );

  if (expSectionIndex >= 0) {
    const endIndex = findNextSectionIndex(lines, expSectionIndex + 1);

    // Look for role patterns in the experience section
    for (let i = expSectionIndex + 1; i < endIndex && i < lines.length; i++) {
      const line = lines[i];

      // Check for role keywords
      for (const keyword of ROLE_KEYWORDS) {
        if (new RegExp(`\\b${keyword}\\b`, "i").test(line)) {
          const entry = parseExperienceLine(lines, i);
          if (entry && !addedCompanies.has(entry.company.toLowerCase())) {
            addedCompanies.add(entry.company.toLowerCase());
            experience.push(entry);
          }
          break;
        }
      }
    }
  }

  // If no structured experience found, try pattern matching
  if (experience.length === 0) {
    // Look for duration patterns which often indicate experience
    for (const pattern of DURATION_PATTERNS) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches.slice(0, 3)) {
          const index = text.indexOf(match);
          const context = text.slice(Math.max(0, index - 100), index + match.length + 100);

          // Try to find role and company from context
          let role = "Role not specified";
          const company = "Company not specified";

          for (const keyword of ROLE_KEYWORDS) {
            const roleRegex = new RegExp(`([A-Za-z\\s]*\\b${keyword}\\b[A-Za-z\\s]*)`, "i");
            const roleMatch = context.match(roleRegex);
            if (roleMatch) {
              role = roleMatch[1].trim().slice(0, 50);
              break;
            }
          }

          if (role !== "Role not specified" && !addedCompanies.has(match.toLowerCase())) {
            addedCompanies.add(match.toLowerCase());
            experience.push({
              company,
              role,
              duration: match,
            });
          }
        }
      }
    }
  }

  return experience.slice(0, 10); // Limit to 10 entries
}

/**
 * Parse a single experience line and surrounding context
 */
function parseExperienceLine(
  lines: string[],
  index: number
): ExperienceEntry | null {
  const line = lines[index];

  // Extract role (the part with role keywords)
  let role = "";
  for (const keyword of ROLE_KEYWORDS) {
    const roleRegex = new RegExp(`([A-Za-z\\s]*\\b${keyword}\\b[A-Za-z\\s]*)`, "i");
    const match = line.match(roleRegex);
    if (match) {
      role = match[1].trim();
      break;
    }
  }

  if (!role) return null;

  // Look for company name in same line or next line
  let company = "Company not specified";
  const companyMatch = line.match(/(?:at|@|,)\s*([A-Za-z0-9\s&.]+)/i);
  if (companyMatch) {
    company = companyMatch[1].trim();
  } else if (index + 1 < lines.length) {
    // Check next line
    const nextLine = lines[index + 1].trim();
    if (nextLine && !ROLE_KEYWORDS.some((kw) => new RegExp(`\\b${kw}\\b`, "i").test(nextLine))) {
      company = nextLine.slice(0, 50);
    }
  }

  // Look for duration
  let duration: string | null = null;
  for (const pattern of DURATION_PATTERNS) {
    for (let i = Math.max(0, index - 1); i <= Math.min(lines.length - 1, index + 2); i++) {
      const durationMatch = lines[i].match(pattern);
      if (durationMatch) {
        duration = durationMatch[0];
        break;
      }
    }
    if (duration) break;
  }

  return {
    company: company.slice(0, 100),
    role: role.slice(0, 100),
    duration,
  };
}

/**
 * Extract skills from CV
 */
function extractSkills(text: string): string[] {
  const skills: string[] = [];
  const addedSkills = new Set<string>();

  // Look for each skill keyword in the text
  for (const skill of SKILL_KEYWORDS) {
    const skillRegex = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (skillRegex.test(text)) {
      const normalizedSkill = skill.toLowerCase();
      if (!addedSkills.has(normalizedSkill)) {
        addedSkills.add(normalizedSkill);
        skills.push(skill);
      }
    }
  }

  // Also look for skills in a skills section
  const lines = text.split("\n");
  const skillsSectionIndex = lines.findIndex((line) =>
    /^(skills|technical skills|core competencies|expertise|technologies)/i.test(line.trim())
  );

  if (skillsSectionIndex >= 0) {
    const endIndex = findNextSectionIndex(lines, skillsSectionIndex + 1);

    for (let i = skillsSectionIndex + 1; i < endIndex && i < lines.length; i++) {
      const line = lines[i];

      // Split by common delimiters
      const potentialSkills = line.split(/[,|•·\-:]+/);

      for (const potentialSkill of potentialSkills) {
        const cleaned = potentialSkill.trim();
        if (cleaned.length >= 2 && cleaned.length <= 30) {
          const normalizedSkill = cleaned.toLowerCase();
          if (!addedSkills.has(normalizedSkill)) {
            addedSkills.add(normalizedSkill);
            skills.push(cleaned);
          }
        }
      }
    }
  }

  return skills.slice(0, 50); // Limit to 50 skills
}

/**
 * Extract interests from CV
 */
function extractInterests(text: string): string[] {
  const interests: string[] = [];
  const addedInterests = new Set<string>();

  // Look for each interest keyword
  for (const interest of INTEREST_KEYWORDS) {
    const interestRegex = new RegExp(
      `\\b${interest.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
      "i"
    );
    if (interestRegex.test(text)) {
      const normalizedInterest = interest.toLowerCase();
      if (!addedInterests.has(normalizedInterest)) {
        addedInterests.add(normalizedInterest);
        interests.push(interest);
      }
    }
  }

  // Also check interests/hobbies section
  const lines = text.split("\n");
  const interestsSectionIndex = lines.findIndex((line) =>
    /^(interests|hobbies|extracurricular|activities|personal)/i.test(line.trim())
  );

  if (interestsSectionIndex >= 0) {
    const endIndex = findNextSectionIndex(lines, interestsSectionIndex + 1);

    for (let i = interestsSectionIndex + 1; i < endIndex && i < lines.length; i++) {
      const line = lines[i];
      const potentialInterests = line.split(/[,|•·\-:]+/);

      for (const potentialInterest of potentialInterests) {
        const cleaned = potentialInterest.trim();
        if (cleaned.length >= 3 && cleaned.length <= 30) {
          const normalizedInterest = cleaned.toLowerCase();
          if (!addedInterests.has(normalizedInterest)) {
            addedInterests.add(normalizedInterest);
            interests.push(cleaned);
          }
        }
      }
    }
  }

  return interests.slice(0, 20); // Limit to 20 interests
}

/**
 * Validate if a file type is supported for CV parsing
 */
export function isSupportedFileType(mimeType: string): mimeType is SupportedMimeType {
  return Object.values(SUPPORTED_MIME_TYPES).includes(mimeType as SupportedMimeType);
}

/**
 * Get file extension from MIME type
 */
export function getExtensionFromMimeType(mimeType: string): string | null {
  switch (mimeType) {
    case SUPPORTED_MIME_TYPES.PDF:
      return "pdf";
    case SUPPORTED_MIME_TYPES.DOCX:
      return "docx";
    default:
      return null;
  }
}
