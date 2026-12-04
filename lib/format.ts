export const kg = (n: number) => n.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ')
export const fcfa = (n: number) => n.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, '.')
export const initiales = (nom: string) =>
  nom.split(' ').map((m) => m[0]).slice(0, 2).join('').toUpperCase()
export const jour = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })