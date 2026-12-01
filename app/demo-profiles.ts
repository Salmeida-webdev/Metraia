export const demoProfiles = [
  { id: "u-helena", name: "Helena Ramos", email: "helena@metraia.demo", role: "admin" as const, initials: "HR", color: "#ff8d69" },
  { id: "u-caio", name: "Caio Nunes", email: "caio@metraia.demo", role: "manager" as const, initials: "CN", color: "#8a9f7d" },
  { id: "u-julia", name: "Júlia Menezes", email: "julia@metraia.demo", role: "manager" as const, initials: "JM", color: "#c7907c" },
  { id: "u-maya", name: "Maya Alves", email: "maya@metraia.demo", role: "collaborator" as const, initials: "MA", color: "#7d9ea0" },
  { id: "u-ravi", name: "Ravi Costa", email: "ravi@metraia.demo", role: "collaborator" as const, initials: "RC", color: "#bcaa67" },
  { id: "u-livia", name: "Lívia Rocha", email: "livia@metraia.demo", role: "collaborator" as const, initials: "LR", color: "#a58cbb" },
];

export const profileRoleLabels = { admin: "Administrador", manager: "Gestor", collaborator: "Colaborador" } as const;
