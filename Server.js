Parfait ! Maintenant, voici le code à coller dans la grande zone de texte sous le nom. Je te le redonne ici pour que tu n'aies pas à chercher le document.

const express = require('express');
const cors = require('cors');

const app = express();
app.use(express.json({ limit: '8mb' }));

// Pendant les tests, tu peux laisser '*'.
const SITE = process.env.SITE_AUTORISE || '*';
app.use(cors({ origin: SITE }));

const CLE = process.env.ANTHROPIC_API_KEY;
const MODELE = process.env.MODELE || 'claude-sonnet-4-5';

// Limite : 20 analyses par heure et par appareil.
const compteur = {};
function limite(ip) {
  const heure = Math.floor(Date.now() / 3600000);
  const cle = ip + ':' + heure;
  compteur[cle] = (compteur[cle] || 0) + 1;
  return compteur[cle] <= 20;
}

app.get('/', (req, res) => res.send('Serveur FIFA en marche'));

app.post('/lire-capture', async (req, res) => {
  try {
    if (!CLE) { return res.status(500).json({ erreur: 'Clé API manquante sur le serveur.' }); }
    if (!limite(req.ip)) { return res.status(429).json({ erreur: "Trop d'analyses, réessaie plus tard." }); }

    const { image, type } = req.body;
    const typesOk = ['image/jpeg', 'image/png', 'image/webp'];
    if (!image || !typesOk.includes(type)) {
      return res.status(400).json({ erreur: 'Envoie une image jpeg, png ou webp.' });
    }

    const consigne = "Voici une capture d'un match du jeu vidéo FIFA. Lis uniquement ce qui est visible. " +
      'Réponds seulement avec un objet JSON valide, sans texte autour, avec ces champs : ' +
      'nomA, nomB, minute, butsA, butsB, tirsA, tirsB, cadresA, cadresB, possA, possB. ' +
      "Les nombres sont des nombres. Si une valeur n'est pas visible, mets null. N'invente rien.";

    const reponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': CLE,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: MODELE,
        max_tokens: 400,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: type, data: image } },
            { type: 'text', text: consigne }
          ]
        }]
      })
    });

    const donnees = await reponse.json();
    if (!reponse.ok) {
      return res.status(502).json({ erreur: 'Le service de lecture a répondu avec une erreur.' });
    }

    const texte = (donnees.content || []).map(c => c.text || '').join('');
    const debut = texte.indexOf('{');
    const fin = texte.lastIndexOf('}');
    if (debut < 0 || fin < 0) { return res.status(502).json({ erreur: 'Lecture impossible.' }); }

    let resultat;
    try { resultat = JSON.parse(texte.slice(debut, fin + 1)); }
    catch (e) { return res.status(502).json({ erreur: 'Lecture impossible.' }); }

    res.json(resultat);
  } catch (e) {
    res.status(500).json({ erreur: 'Erreur du serveur.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Serveur prêt sur le port ' + PORT));

Copie tout le bloc, colle-le dans la grande zone de texte de GitHub, puis appuie sur « Valider les modifications », deux fois comme tout à l'heure. Dis-moi quand c'est fait.
