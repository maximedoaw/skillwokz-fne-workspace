import { fneAgencyDirectory } from "@/lib/onboarding";

// Contacts publiés dans l’annuaire du FNE.
const emails: Record<string, string> = {
  "Agence Centrale": "fneyaounde@fnecm.org",
  "Agence de Mvolyé": "fnemvolye@fnecm.org",
  "Agence de Bonabéri": "fnebonaberi@fnecm.org",
  "Agence de Douala Bali": "fnedouala@fnecm.org",
  "Agence de Douala Bassa": "fnedoualabassa@fnecm.org",
  "Agence de Nkongsamba": "fnenkongsamba@fnecm.org",
  "Agence de Bafia": "fnebafia@yahoo.fr",
  "Agence de Bertoua": "fnebertoua@fnecm.org",
  "Agence de Maroua": "fnemaroua@fnecm.org",
  "Agence de Ngaoundéré": "fnengaoundere@fnecm.org",
  "Agence de Garoua": "fnegaroua@fnecm.org",
  "Agence de Bamenda": "nefbamenda@fnecm.org",
  "Agence de Bafoussam": "fnebafoussam@fnecm.org",
  "Agence d’Ebolowa": "fneebolowa@fnecm.org",
  "Agence de Kribi": "fnekribi@fnecm.org",
  "Agence de Sangmélima": "fnesangmelima@fnecm.org",
  "Agence de Limbé": "fnelimbe@fnecm.org",
};

const publishedPhones: Record<string, string> = {
  "Agence Centrale": "222 23 00 62 - 222 23 41 34",
  "Agence de Mvolyé": "222 31 18 84",
  "Agence de Nkongsamba": "677 559 220",
  "Agence d’Ebolowa": "677 54 32 49 - 693 73 41 90",
  "Agence de Kribi": "222 46 17 65",
};

export const fneAgencyContactReference = [
  "Annuaire des 17 agences FNE, source https://f.fnecm.org/index.php/fr/contacts/agences. Téléphones avec indicatif +237. Donne les coordonnées demandées et précise que leur disponibilité peut évoluer.",
  ...fneAgencyDirectory.map((agency) =>
    `${agency.region} | ${agency.city} | ${agency.name} | ${agency.address} | ${(publishedPhones[agency.name] ?? agency.phone).split(' - ').map((phone) => '+237 ' + phone).join(' / ')} | ${emails[agency.name] ?? "E-mail non publié"}`,
  ),
  "Direction générale, Yaoundé, Elig-Essono, rue Girafe Hôtel : contact@fnecm.org, +237 222 22 51 81.",
].join("\n");
