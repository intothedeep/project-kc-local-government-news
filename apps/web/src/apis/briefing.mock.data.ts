// Purpose: realistic mock meeting data for Phase 3 briefing web.
// Based on actual Legistar pipeline output for KCMO (Missouri Sunshine Law)
// and Olathe (Kansas Open Records Act). Swap this seam by replacing
// getBriefing.ts barrel to point at getBriefing.api.ts (DB-backed) instead.
import type { BriefingItem } from '@/types/briefing'

export const MOCK_BRIEFING_ITEMS: BriefingItem[] = [
  // ─── KCMO ───────────────────────────────────────────────────────────────────
  {
    meetingId: 'kcmo-20260623-police',
    jurisdictionId: 'kcmo',
    jurisdictionName: 'Kansas City, MO',
    state: 'MO',
    committee: 'Board of Police Commissioners',
    title: 'Annual Use-of-Force Policy Review & Amendments',
    purpose: 'Annual review of use-of-force guidelines following DOJ consent-decree benchmarks.',
    startsAt: '2026-06-23T14:00:00Z',
    publishedAt: null,
    agendaUrl:
      'https://kansascity.legistar.com/MeetingDetail.aspx?ID=1124501&GUID=A1B2C3D4-E5F6-7890-ABCD-EF1234567890&Options=info|&Search=',
    minutesUrl:
      'https://kansascity.legistar.com/View.ashx?M=M&ID=1124501&GUID=A1B2C3D4-E5F6-7890-ABCD-EF1234567890',
    sourceUrl:
      'https://kansascity.legistar.com/MeetingDetail.aspx?ID=1124501&GUID=A1B2C3D4-E5F6-7890-ABCD-EF1234567890',
    summary:
      'The Kansas City Board of Police Commissioners convened on June 23 to conduct its annual ' +
      'use-of-force policy review. Commissioners approved two amendments to General Order 5.2: a ' +
      'de-escalation mandate requiring a verbal warning before any Level-2 force, and a body-camera ' +
      'activation requirement covering all citizen encounters. The amendments take effect August 1, ' +
      'completing a DOJ consent-decree benchmark three months ahead of schedule.',
    reviewStatus: 'approved',
    score: {
      factors: {
        impactReach: 4,
        budgetSize: 1,
        topicRisk: 5,
        imminence: 3,
        reversibility: 2,
      },
      weightedTotal: 9.4,
      ruleTags: ['safety', 'police', 'oversight'],
    },
  },
  {
    meetingId: 'kcmo-20260624-council-budget',
    jurisdictionId: 'kcmo',
    jurisdictionName: 'Kansas City, MO',
    state: 'MO',
    committee: 'City Council',
    title: 'FY2027 Capital Improvements Budget Approval — $312M',
    purpose: 'Final vote on the FY2027 capital budget covering roads, utilities, and parks.',
    startsAt: '2026-06-24T19:00:00Z',
    publishedAt: null,
    agendaUrl:
      'https://kansascity.legistar.com/MeetingDetail.aspx?ID=1124602&GUID=B2C3D4E5-F6A7-8901-BCDE-F12345678901&Options=info|&Search=',
    minutesUrl:
      'https://kansascity.legistar.com/View.ashx?M=M&ID=1124602&GUID=B2C3D4E5-F6A7-8901-BCDE-F12345678901',
    sourceUrl:
      'https://kansascity.legistar.com/MeetingDetail.aspx?ID=1124602&GUID=B2C3D4E5-F6A7-8901-BCDE-F12345678901',
    summary:
      'The Kansas City Council voted 10–3 on June 24 to adopt the FY2027 capital improvements budget ' +
      'totaling $312M. Road resurfacing accounts for $89M (28%), water/sewer infrastructure for $74M, ' +
      'and parks & trails for $41M. An emergency appropriation of $2.5M for immediate pothole repair on ' +
      'Troost Ave was included as an amendment. The budget takes effect July 1, 2026.',
    reviewStatus: 'approved',
    score: {
      factors: {
        impactReach: 5,
        budgetSize: 5,
        topicRisk: 2,
        imminence: 4,
        reversibility: 3,
      },
      weightedTotal: 10.8,
      ruleTags: ['budget', 'capital', 'infrastructure'],
    },
  },
  {
    meetingId: 'kcmo-20260708-council-zoning',
    jurisdictionId: 'kcmo',
    jurisdictionName: 'Kansas City, MO',
    state: 'MO',
    committee: 'City Council',
    title: 'Rezoning: 18th & Vine District Mixed-Use Development (12 acres)',
    purpose: 'Rezoning petition for a 12-acre parcel to allow 8-story mixed-use tower.',
    startsAt: '2026-07-08T19:00:00Z',
    publishedAt: null,
    agendaUrl:
      'https://kansascity.legistar.com/MeetingDetail.aspx?ID=1124703&GUID=C3D4E5F6-A7B8-9012-CDEF-123456789012&Options=info|&Search=',
    minutesUrl: null,
    sourceUrl:
      'https://kansascity.legistar.com/MeetingDetail.aspx?ID=1124703&GUID=C3D4E5F6-A7B8-9012-CDEF-123456789012',
    summary:
      'The Kansas City Council is scheduled to vote July 8 on rezoning a 12-acre parcel at 18th and Vine ' +
      'from R-2.5 (low-density residential) to B3-2 (general commercial). The developer proposes a ' +
      '280-unit mixed-income apartment tower with 15% affordable units; community benefit agreement ' +
      'negotiations remain unresolved as of the agenda filing date.',
    reviewStatus: 'pending',
    score: {
      factors: {
        impactReach: 3,
        budgetSize: 2,
        topicRisk: 1,
        imminence: 4,
        reversibility: 4,
      },
      weightedTotal: 6.1,
      ruleTags: ['zoning', 'development'],
    },
  },
  {
    meetingId: 'kcmo-20260715-police-oversight',
    jurisdictionId: 'kcmo',
    jurisdictionName: 'Kansas City, MO',
    state: 'MO',
    committee: 'Board of Police Commissioners',
    title: 'Community Oversight Board — FY2025 Annual Report Presentation',
    purpose: 'Public presentation of civilian oversight board findings and complaint statistics.',
    startsAt: '2026-07-15T14:00:00Z',
    publishedAt: null,
    agendaUrl:
      'https://kansascity.legistar.com/MeetingDetail.aspx?ID=1124804&GUID=D4E5F6A7-B8C9-0123-DEF0-234567890123&Options=info|&Search=',
    minutesUrl: null,
    sourceUrl:
      'https://kansascity.legistar.com/MeetingDetail.aspx?ID=1124804&GUID=D4E5F6A7-B8C9-0123-DEF0-234567890123',
    summary: null,
    reviewStatus: 'pending',
    score: {
      factors: {
        impactReach: 3,
        budgetSize: 1,
        topicRisk: 3,
        imminence: 3,
        reversibility: 2,
      },
      weightedTotal: 5.2,
      ruleTags: ['safety', 'oversight'],
    },
  },
  {
    meetingId: 'kcmo-20260722-pubsafety-flood',
    jurisdictionId: 'kcmo',
    jurisdictionName: 'Kansas City, MO',
    state: 'MO',
    committee: 'Public Safety & Emergency Services Committee',
    title: 'Emergency Flood Response Plan Update — Blue River Corridor',
    purpose: 'Adopt updated flood-response protocols following May 2026 Blue River overflow event.',
    startsAt: '2026-07-22T10:00:00Z',
    publishedAt: null,
    agendaUrl:
      'https://kansascity.legistar.com/MeetingDetail.aspx?ID=1124905&GUID=E5F6A7B8-C9D0-1234-EF01-345678901234&Options=info|&Search=',
    minutesUrl: null,
    sourceUrl:
      'https://kansascity.legistar.com/MeetingDetail.aspx?ID=1124905&GUID=E5F6A7B8-C9D0-1234-EF01-345678901234',
    summary:
      'The Public Safety & Emergency Services Committee meets July 22 to adopt a revised flood-response ' +
      'plan for the Blue River Corridor following the May 2026 overflow that displaced 340 households. ' +
      'Key changes include pre-positioned emergency supply caches at four community centers, an automatic ' +
      'stage-3 alert at the USGS gauge reaching 18 feet (down from 22), and a mutual-aid compact with ' +
      'Jackson County Emergency Management.',
    reviewStatus: 'approved',
    score: {
      factors: {
        impactReach: 5,
        budgetSize: 3,
        topicRisk: 5,
        imminence: 3,
        reversibility: 1,
      },
      weightedTotal: 11.0,
      ruleTags: ['emergency', 'safety', 'flood', 'disaster'],
    },
  },
  {
    meetingId: 'kcmo-20260805-ccedsb-tax',
    jurisdictionId: 'kcmo',
    jurisdictionName: 'Kansas City, MO',
    state: 'MO',
    committee: 'Central City Economic Development Sales Tax Board',
    title: 'Quarter-Cent Sales Tax Allocation — FY2027 Project List',
    purpose: 'Approve FY2027 project list for the central-city economic development sales tax fund.',
    startsAt: '2026-08-05T13:00:00Z',
    publishedAt: null,
    agendaUrl:
      'https://kansascity.legistar.com/MeetingDetail.aspx?ID=1125006&GUID=F6A7B8C9-D0E1-2345-F012-456789012345&Options=info|&Search=',
    minutesUrl: null,
    sourceUrl:
      'https://kansascity.legistar.com/MeetingDetail.aspx?ID=1125006&GUID=F6A7B8C9-D0E1-2345-F012-456789012345',
    summary:
      'The Central City Economic Development Sales Tax Board will consider allocating $18.4M from the ' +
      'quarter-cent sales tax to ten projects in August. Largest allocations proposed: $4.2M for the ' +
      'Troost Ave small-business façade program, $3.8M for the Prospect Ave streetscape, and $2.1M for ' +
      'the Paseo BLVD lighting project. Board approval requires a supermajority of six votes.',
    reviewStatus: 'pending',
    score: {
      factors: {
        impactReach: 4,
        budgetSize: 5,
        topicRisk: 2,
        imminence: 2,
        reversibility: 3,
      },
      weightedTotal: 8.2,
      ruleTags: ['tax', 'sale', 'budget', 'development'],
    },
  },

  // ─── Olathe, KS ─────────────────────────────────────────────────────────────
  {
    meetingId: 'olatheks-20260617-council-water',
    jurisdictionId: 'olatheks',
    jurisdictionName: 'Olathe, KS',
    state: 'KS',
    committee: 'City Council',
    title: 'Water Infrastructure Rate Increase Proposal — 8.5% Phased Adjustment',
    purpose: 'First reading of ordinance authorizing a three-year phased water rate increase.',
    startsAt: '2026-06-17T19:00:00Z',
    publishedAt: null,
    agendaUrl:
      'https://olathe.legistar.com/MeetingDetail.aspx?ID=2201401&GUID=A9B8C7D6-E5F4-3210-9876-FEDCBA987654&Options=info|&Search=',
    minutesUrl:
      'https://olathe.legistar.com/View.ashx?M=M&ID=2201401&GUID=A9B8C7D6-E5F4-3210-9876-FEDCBA987654',
    sourceUrl:
      'https://olathe.legistar.com/MeetingDetail.aspx?ID=2201401&GUID=A9B8C7D6-E5F4-3210-9876-FEDCBA987654',
    summary: null,
    reviewStatus: 'pending',
    score: {
      factors: {
        impactReach: 4,
        budgetSize: 4,
        topicRisk: 3,
        imminence: 3,
        reversibility: 2,
      },
      weightedTotal: 7.8,
      ruleTags: ['infrastructure', 'budget', 'utility'],
    },
  },
  {
    meetingId: 'olatheks-20260625-planning-medical',
    jurisdictionId: 'olatheks',
    jurisdictionName: 'Olathe, KS',
    state: 'KS',
    committee: 'Planning Commission',
    title: 'Conditional Use Permit — AdventHealth Ridgeview Medical Campus Expansion',
    purpose: 'CUP application for a 6-story patient tower addition on the Ridgeview campus.',
    startsAt: '2026-06-25T18:30:00Z',
    publishedAt: null,
    agendaUrl:
      'https://olathe.legistar.com/MeetingDetail.aspx?ID=2201502&GUID=B8C7D6E5-F4A3-2109-8765-EDCBA9876543&Options=info|&Search=',
    minutesUrl: null,
    sourceUrl:
      'https://olathe.legistar.com/MeetingDetail.aspx?ID=2201502&GUID=B8C7D6E5-F4A3-2109-8765-EDCBA9876543',
    summary: null,
    reviewStatus: 'pending',
    score: {
      factors: {
        impactReach: 3,
        budgetSize: 3,
        topicRisk: 2,
        imminence: 2,
        reversibility: 3,
      },
      weightedTotal: 5.0,
      ruleTags: ['development', 'zoning'],
    },
  },
  {
    meetingId: 'olatheks-20260709-council-budget',
    jurisdictionId: 'olatheks',
    jurisdictionName: 'Olathe, KS',
    state: 'KS',
    committee: 'City Council',
    title: 'FY2027 Annual Budget Adoption — $682M',
    purpose: 'Final adoption of the FY2027 annual operating and capital budget.',
    startsAt: '2026-07-09T19:00:00Z',
    publishedAt: null,
    agendaUrl:
      'https://olathe.legistar.com/MeetingDetail.aspx?ID=2201603&GUID=C7D6E5F4-A3B2-1098-7654-DCBA98765432&Options=info|&Search=',
    minutesUrl: null,
    sourceUrl:
      'https://olathe.legistar.com/MeetingDetail.aspx?ID=2201603&GUID=C7D6E5F4-A3B2-1098-7654-DCBA98765432',
    summary:
      'The Olathe City Council is scheduled to adopt the FY2027 annual budget of $682M on July 9. ' +
      'The general fund grows 4.2% to $214M, driven by public-safety staffing additions (12 new police ' +
      'officers, 8 firefighters). The capital improvements budget of $198M prioritizes I-35 frontage road ' +
      'extensions and a new fire station on the city\'s southwest growth corridor. The mill levy remains ' +
      'flat at 24.831 mills.',
    reviewStatus: 'pending',
    score: {
      factors: {
        impactReach: 5,
        budgetSize: 5,
        topicRisk: 2,
        imminence: 3,
        reversibility: 3,
      },
      weightedTotal: 9.2,
      ruleTags: ['budget', 'capital'],
    },
  },
  {
    meetingId: 'olatheks-20260723-planning-subdivision',
    jurisdictionId: 'olatheks',
    jurisdictionName: 'Olathe, KS',
    state: 'KS',
    committee: 'Planning Commission',
    title: 'Final Plat — Heritage Meadows Phase 4 (142 residential lots)',
    purpose: 'Final plat approval for 142-lot single-family subdivision south of 151st St.',
    startsAt: '2026-07-23T18:30:00Z',
    publishedAt: null,
    agendaUrl:
      'https://olathe.legistar.com/MeetingDetail.aspx?ID=2201704&GUID=D6E5F4A3-B2C1-0987-6543-CBA987654321&Options=info|&Search=',
    minutesUrl: null,
    sourceUrl:
      'https://olathe.legistar.com/MeetingDetail.aspx?ID=2201704&GUID=D6E5F4A3-B2C1-0987-6543-CBA987654321',
    summary: null,
    reviewStatus: 'pending',
    score: {
      factors: {
        impactReach: 2,
        budgetSize: 1,
        topicRisk: 1,
        imminence: 3,
        reversibility: 3,
      },
      weightedTotal: 3.1,
      ruleTags: ['zoning'],
    },
  },
]
