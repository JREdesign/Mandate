/** Scenario estimates, base month January 2027. Not observed 2027 accounts. */
export const SPAIN = {
  wages: [2100, 2900, 4000], // USD per person and month
  wageCeiling: 3650, withholding: [.105, .17, .245], upperShare: .22,
  eligiblePayroll: .91, vatShare: .54, taxableCarbon: .65,
  tobaccoShare: .012, drinkShare: .018, wealthyShare: .26,
  serviceIncome: .071, // sales, charges, rents and other non-tax receipts
  monthlyPayroll: 15.6, publicJobs: 4.16e6, monthlyService: 25.9,
  presidentialSalaryAnnualUSD: 95_000, // Opening amount under D-158, until a vote changes it.
  pension: 1510, pensionCoverage: .98, compensation: 1070, insured: .73,
  otherSupport: 3.35, population: 49.64e6,
  creditorIds: {
    nacional: { name: 'Consorcio Bancario Nacional', post: 'banca-nacional', type: 'Banca privada nacional', spread: 0 },
    exterior: { name: 'Sindicato de Bancos Internacionales', post: 'banca-exterior', type: 'Banca privada exterior', spread: .35 },
    fondo: { name: 'Fondo Europeo de Asistencia', post: 'gestion-acreedor', type: 'Institución supranacional simulada', spread: -1.5 },
    bilateral: { name: 'Tesoro francés', post: 'credito-bilateral', type: 'Estado extranjero', spread: -.8 },
  },
};
