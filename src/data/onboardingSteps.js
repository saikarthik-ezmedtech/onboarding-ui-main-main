// New structure: 5 main stages with sub-stages
export const onboardingStages = [
  {
    id: 1,
    stageName: "Request for Demo",
    phase: "Initial Engagement",
    responsibleTeam: "Nagaraju team",
    status: "Not Started",
    completionDate: null,
    description: "Conduct Introductory Call/Demo with Clinic",
    subStages: [
      {
        id: 1.1,
        task: "Request for Demo",
        description: "Conduct Introductory Call/Demo with Clinic",
        status: "Not Started",
        completionDate: null,
        notes: ""
      }
    ]
  },
  {
    id: 2,
    stageName: "Questionnaire & Legal Documents",
    phase: "Compliance & Legal Setup",
    responsibleTeam: "Malavika",
    status: "Not Started",
    completionDate: null,
    description: "Send Clinic Onboarding Questionnaire and Execute Legal Documents",
    subStages: [
      {
        id: 2.1,
        task: "Send Clinic Onboarding Questionnaire",
        description: "Send Clinic Onboarding Questionnaire",
        status: "Not Started",
        completionDate: null,
        notes: "",
        questionnaire: {
          clinic_name: "",
          doctor_name: "",
          email: "",
          phone: "",
          address: "",
          practice_type: "",
          number_of_providers: "",
          current_system: "",
          integration_requirements: "",
          submitted: false,
          submitted_at: null
        }
      },
      {
        id: 2.2,
        task: "Execute Business Associate Agreement (BAA) for sign",
        description: "Execute Business Associate Agreement (BAA) for sign",
        status: "Not Started",
        completionDate: null,
        notes: "",
        document: {
          type: "baa",
          original_url: null,
          status: "not_uploaded", // not_uploaded, uploaded, signed, verified
          signed_url: null,
          sent_at: null,
          completed_at: null
        }
      },
      {
        id: 2.3,
        task: "Execute Master Service Agreement (MSA) for sign",
        description: "Execute Master Service Agreement (MSA) for sign",
        status: "Not Started",
        completionDate: null,
        notes: "",
        document: {
          type: "msa",
          original_url: null,
          status: "not_uploaded",
          signed_url: null,
          sent_at: null,
          completed_at: null
        }
      }
    ]
  },
  {
    id: 3,
    stageName: "Technical Provisioning",
    phase: "Technical Provisioning",
    responsibleTeam: "Jnanendra/Srini",
    status: "Not Started",
    completionDate: null,
    description: "Set up technical infrastructure, API integration, and dashboard configuration",
    subStages: [
      {
        id: 3.1,
        task: "Create Clinic Account in EzMedTech Admin Console",
        description: "Create Clinic Account in EzMedTech Admin Console",
        status: "Not Started",
        completionDate: null,
        notes: ""
      },
      {
        id: 3.2,
        task: "Generate Clinic-specific API Key and share securely",
        description: "Generate Clinic-specific API Key and share securely",
        status: "Not Started",
        completionDate: null,
        notes: ""
      },
      {
        id: 3.3,
        task: "Add clinic API key in Open Dental",
        description: "Add clinic API key in Open Dental (Clinic Admin)",
        status: "Not Started",
        completionDate: null,
        notes: ""
      },
      {
        id: 3.4,
        task: "Setup Clinic Dashboard (Calendar, Providers, Notifications)",
        description: "Setup Clinic Dashboard (Calendar, Providers, Notifications)",
        status: "Not Started",
        completionDate: null,
        notes: ""
      }
    ]
  },
  {
    id: 4,
    stageName: "Voice & Call Setup",
    phase: "Voice & Call Setup",
    responsibleTeam: "Nagaraju",
    status: "Not Started",
    completionDate: null,
    description: "Configure call forwarding service integration",
    subStages: [
      {
        id: 4.1,
        task: "Configure Call Forwarding (RingCentral/Twilio/Mango)",
        description: "Configure Call Forwarding (RingCentral/Twilio/Mango)",
        status: "Not Started",
        completionDate: null,
        notes: ""
      }
    ]
  },
  {
    id: 5,
    stageName: "Testing & Go-Live",
    phase: "Testing & Go-Live",
    responsibleTeam: "Jnanendra/Srini/Nagaraju team",
    status: "Not Started",
    completionDate: null,
    description: "Perform End-to-End Testing and Go-Live with Ongoing Support",
    subStages: [
      {
        id: 5.1,
        task: "Perform End-to-End Testing (Booking, API, Notifications)",
        description: "Perform End-to-End Testing (Booking, API, Notifications)",
        status: "Not Started",
        completionDate: null,
        notes: ""
      },
      {
        id: 5.2,
        task: "Go-Live and Enable Ongoing Support",
        description: "Go-Live and Enable Ongoing Support",
        status: "Not Started",
        completionDate: null,
        notes: ""
      }
    ]
  }
];

// Legacy structure for backward compatibility (if needed)
export const onboardingSteps = onboardingStages.flatMap(stage => 
  stage.subStages.map(subStage => ({
    id: subStage.id,
    phase: stage.phase,
    task: subStage.task,
    description: subStage.description,
    responsibleTeam: stage.responsibleTeam,
    status: subStage.status,
    completionDate: subStage.completionDate,
    notes: subStage.notes || "",
    documents: [],
    ...(subStage.questionnaire && { questionnaire: subStage.questionnaire }),
    ...(subStage.document && { document: subStage.document })
  }))
);

export const etaSteps = [
  { step: 1, task: "Request for Demo", documents: [] },
  { step: 2, task: "Complete Questionnaire and Sign Documents", documents: [] },
  { step: 3, task: "Technical Provisioning", documents: [] },
  { step: 4, task: "Voice & Call Setup", documents: [] },
  { step: 5, task: "Testing & Go-Live", documents: [] }
];
