// Réglages de l'app : ceux de app.json, plus l'adresse de la version web quand elle est
// publiée dans un sous-dossier (GitHub Pages : https://<compte>.github.io/<dépôt>/).
// `EXPO_BASE_URL` est fourni par .github/workflows/web.yml ; en local, rien ne change.
module.exports = ({ config }) => {
  const baseUrl = process.env.EXPO_BASE_URL;
  if (!baseUrl) return config;
  return { ...config, experiments: { ...config.experiments, baseUrl } };
};
