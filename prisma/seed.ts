import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  await prisma.attachment.deleteMany();
  await prisma.proposalHistory.deleteMany();
  await prisma.query.deleteMany();
  await prisma.milestone.deleteMany();
  await prisma.proposal.deleteMany();
  await prisma.grievance.deleteMany();
  await prisma.eOIProfile.deleteMany();
  await prisma.trialRecord.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.callForProposal.deleteMany();
  await prisma.resourceItem.deleteMany();
  await prisma.eventItem.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("Demo@123", 10);

  const investigator = await prisma.user.create({
    data: {
      email: "investigator@ctru.demo",
      passwordHash,
      name: "Investigator / PI",
      role: "INVESTIGATOR",
      institution: "Grant Medical College, Mumbai",
      designation: "Principal Investigator",
    },
  });
  const admin = await prisma.user.create({
    data: {
      email: "admin@ctru.demo",
      passwordHash,
      name: "CTRU Administrator",
      role: "ADMIN",
      institution: "CHAKRA CTRU",
      designation: "Portal Administrator",
    },
  });
  const reviewer = await prisma.user.create({
    data: {
      email: "reviewer@ctru.demo",
      passwordHash,
      name: "Scientific Reviewer",
      role: "REVIEWER",
      institution: "BJ Medical College, Pune",
      designation: "Scientific Reviewer",
    },
  });
  await prisma.user.create({
    data: {
      email: "committee@ctru.demo",
      passwordHash,
      name: "Committee Member",
      role: "COMMITTEE",
      institution: "CHAKRA CTRU",
      designation: "Committee Member",
    },
  });
  await prisma.user.create({
    data: {
      email: "authority@ctru.demo",
      passwordHash,
      name: "Approving Authority",
      role: "AUTHORITY",
      institution: "CHAKRA CTRU",
      designation: "Approving Authority",
    },
  });
  await prisma.user.create({
    data: {
      email: "sponsor@ctru.demo",
      passwordHash,
      name: "Sponsor",
      role: "SPONSOR",
      institution: "PharmaCare India Pvt Ltd",
      designation: "Clinical Operations Lead",
    },
  });

  const callOpen = await prisma.callForProposal.create({
    data: {
      title: "Translational Research Grant Cycle 2026",
      thematicArea: "Translational & Clinical Research",
      openDate: new Date("2026-07-01"),
      closeDate: new Date("2026-08-31"),
      status: "OPEN",
      description: "Statewide call for translational and clinical research proposals.",
    },
  });
  await prisma.callForProposal.create({
    data: {
      title: "Multicentric Clinical Trials Seed Grant",
      thematicArea: "Clinical Trials",
      openDate: new Date("2026-09-01"),
      closeDate: new Date("2026-10-15"),
      status: "UPCOMING",
    },
  });
  await prisma.callForProposal.create({
    data: {
      title: "Public Health Implementation Research 2025",
      thematicArea: "Public Health",
      openDate: new Date("2025-11-01"),
      closeDate: new Date("2025-12-31"),
      status: "CLOSED",
    },
  });

  await prisma.announcement.createMany({
    data: [
      {
        text: "Call for Proposals - Translational Research 2026 is now OPEN until 31 Aug 2026.",
        date: new Date("2026-07-01"),
      },
      {
        text: "CTRU Directory enrollment for Investigators and Sites is open statewide.",
        date: new Date("2026-06-20"),
      },
      {
        text: "GCP refresher workshop scheduled for 25 July 2026 at MUHS Nashik.",
        date: new Date("2026-06-15"),
      },
    ],
  });

  await prisma.proposal.create({
    data: {
      reference: "PR-2026-001",
      title: "Efficacy of community-based hypertension screening in rural Maharashtra",
      abstract:
        "A multicentric study evaluating structured community screening and referral pathways for hypertension across three districts.",
      thematicArea: "Public Health",
      studyType: "Interventional",
      objectives: "Assess screening yield and linkage-to-care rates.",
      methodology: "Cluster randomized design across PHCs.",
      outcomes: "Improved detection and treatment initiation.",
      duration: "24 months",
      piName: investigator.name,
      piEmail: investigator.email,
      coInvestigators: "Co-Investigator A; Co-Investigator B",
      institution: investigator.institution ?? "",
      budgetTotal: "45,00,000",
      budgetHeads: "Manpower, Consumables, Travel, Contingency",
      budgetJustification: "Field staff and screening kits for 12 PHCs.",
      iecStatus: "Approved",
      ctriNumber: "CTRI/2026/01/000111",
      status: "UNDER_SCIENTIFIC_REVIEW",
      callId: callOpen.id,
      applicantId: investigator.id,
      reviewerId: reviewer.id,
      history: {
        create: [
          { status: "SUBMITTED", byUser: investigator.name },
          { status: "UNDER_REVIEW", byUser: admin.name },
          {
            status: "UNDER_SCIENTIFIC_REVIEW",
            byUser: admin.name,
            note: "Assigned to Scientific Reviewer",
          },
        ],
      },
    },
  });

  const p2 = await prisma.proposal.create({
    data: {
      reference: "PR-2026-002",
      title: "Phase II trial of novel oral hypoglycemic adjunct therapy",
      abstract: "Safety and efficacy evaluation of adjunct therapy in Type 2 diabetes.",
      thematicArea: "Clinical Trials",
      studyType: "Clinical Trial - Phase II",
      objectives: "Evaluate HbA1c reduction at 12 weeks.",
      methodology: "Randomized, double-blind, placebo-controlled.",
      outcomes: "Primary: HbA1c change; Secondary: safety events.",
      duration: "18 months",
      piName: investigator.name,
      piEmail: investigator.email,
      institution: investigator.institution ?? "",
      budgetTotal: "78,00,000",
      budgetHeads: "Manpower, Equipment, Consumables, Overhead",
      budgetJustification: "Lab assays and site monitoring costs.",
      iecStatus: "Pending",
      status: "QUERY_RAISED",
      callId: callOpen.id,
      applicantId: investigator.id,
      history: {
        create: [
          { status: "SUBMITTED", byUser: investigator.name },
          {
            status: "QUERY_RAISED",
            byUser: admin.name,
            note: "IEC certificate required",
          },
        ],
      },
    },
  });

  await prisma.query.create({
    data: {
      proposalId: p2.id,
      raisedById: admin.id,
      roleLabel: "ADMIN",
      question:
        "Please upload the IEC approval certificate and clarify biosafety clearance status before scientific review.",
      status: "PENDING",
    },
  });

  await prisma.proposal.create({
    data: {
      reference: "PR-2025-014",
      title: "Antimicrobial stewardship in tertiary care ICUs",
      abstract: "Implementation research on AMS protocols.",
      thematicArea: "Infectious Disease",
      studyType: "Observational",
      objectives: "Reduce inappropriate antibiotic use.",
      methodology: "Before-after study across 4 ICUs.",
      outcomes: "DDD/1000 patient-days reduction.",
      duration: "12 months",
      piName: investigator.name,
      piEmail: investigator.email,
      institution: investigator.institution ?? "",
      budgetTotal: "22,00,000",
      budgetHeads: "Manpower, Contingency",
      budgetJustification: "Data managers and training workshops.",
      iecStatus: "Approved",
      ctriNumber: "CTRI/2025/06/000222",
      status: "APPROVED",
      applicantId: investigator.id,
      history: {
        create: [
          { status: "SUBMITTED", byUser: investigator.name },
          { status: "APPROVED", byUser: "Approving Authority" },
        ],
      },
    },
  });

  await prisma.eOIProfile.createMany({
    data: [
      {
        category: "PI",
        name: "Investigator / PI Demo",
        district: "Mumbai",
        therapeuticArea: "Cardiology / Public Health",
        accreditation: "GCP, ICH",
        experience: "8 trials as PI/Co-I",
        contact: investigator.email,
        status: "APPROVED",
        submittedById: investigator.id,
      },
      {
        category: "INSTITUTION",
        name: "Grant Medical College & Sir JJ Hospital",
        district: "Mumbai",
        therapeuticArea: "Multi-specialty",
        accreditation: "NABH",
        experience: "15+ sponsored trials",
        contact: "research@gmcjj.demo",
        status: "APPROVED",
      },
      {
        category: "LABORATORY",
        name: "Maharashtra Central Research Lab",
        district: "Pune",
        therapeuticArea: "Pathology / Molecular",
        accreditation: "NABL",
        experience: "Clinical trial sample support",
        contact: "lab@mcrl.demo",
        status: "APPROVED",
      },
      {
        category: "CRO",
        name: "WestCoast Clinical Research",
        district: "Thane",
        therapeuticArea: "Oncology, Diabetes",
        accreditation: "GCP",
        experience: "40+ projects",
        contact: "bd@westcoastcro.demo",
        status: "PENDING",
      },
      {
        category: "SPONSOR",
        name: "PharmaCare India Pvt Ltd",
        district: "Pune",
        therapeuticArea: "Metabolic disorders",
        accreditation: "CDSCO registered",
        experience: "Industry sponsor - 12 studies",
        contact: "sponsor@ctru.demo",
        status: "APPROVED",
      },
      {
        category: "SMO",
        name: "SiteLink Management Services",
        district: "Nagpur",
        therapeuticArea: "Multi-therapeutic",
        accreditation: "GCP",
        experience: "Site management across Vidarbha",
        contact: "ops@sitelink.demo",
        status: "APPROVED",
      },
    ],
  });

  await prisma.trialRecord.createMany({
    data: [
      {
        registryId: "MH-CT-0001",
        ctriNumber: "CTRI/2025/06/000222",
        title: "Antimicrobial stewardship in tertiary care ICUs",
        pi: investigator.name,
        sponsor: "CTRU / CHAKRA",
        site: "Grant Medical College, Mumbai",
        district: "Mumbai",
        phase: "N/A (Implementation)",
        therapeuticArea: "Infectious Disease",
        status: "ONGOING",
        recruitment: "Enrolling",
        startDate: new Date("2026-02-01"),
        endDate: new Date("2027-01-31"),
        synopsis: "AMS protocol implementation across four ICUs.",
        proposalRef: "PR-2025-014",
      },
      {
        registryId: "MH-CT-0002",
        ctriNumber: "CTRI/2024/11/000088",
        title: "Vaccine immunogenicity study in adolescents",
        pi: "Site PI",
        sponsor: "Industry Sponsor",
        site: "BJ Medical College, Pune",
        district: "Pune",
        phase: "Phase III",
        therapeuticArea: "Vaccinology",
        status: "COMPLETED",
        recruitment: "Completed",
        startDate: new Date("2024-12-01"),
        endDate: new Date("2025-11-30"),
        synopsis: "Immunogenicity and safety in 12-17 year age group.",
      },
    ],
  });

  await prisma.grievance.create({
    data: {
      reference: "GRV-2026-0004",
      subject: "Delay in screening decision",
      description: "Proposal PR-2026-002 screening decision pending beyond expected timeline.",
      applicantId: investigator.id,
    },
  });

  await prisma.resourceItem.createMany({
    data: [
      { title: "Proposal writing guide & sample frameworks", category: "Guidelines" },
      { title: "Budget templates (year-wise)", category: "Downloads" },
      { title: "Ethics application guidance", category: "Guidelines" },
      { title: "CTRI registration how-to", category: "Guidelines" },
      { title: "MUHS & CTRU research policy documents", category: "Policy" },
    ],
  });

  await prisma.eventItem.createMany({
    data: [
      {
        title: "GCP Refresher Workshop",
        date: new Date("2026-07-25"),
        venue: "MUHS Nashik",
        note: "Registration open",
      },
      {
        title: "Proposal Writing Webinar",
        date: new Date("2026-08-05"),
        venue: "Online",
        note: "Slides available post-event",
      },
    ],
  });

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: "SEED",
      entityType: "SYSTEM",
      details: "Phase I database seeded",
    },
  });

  console.log("Seed complete. Password for all demo users: Demo@123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
