/**
 * Template de script Google Apps Script (Code.gs)
 * Version enrichie avec :
 *   ✅ Suivi financier complet en MAD (CA Livré encaissé, CA par jour, CA par semaine, CA par produit)
 *   ✅ Tableau de bord en direct SANS #ERROR! avec calculs dynamiques
 *   ✅ Compatibilité WhatsApp mobile (iOS & Android) et desktop via api.whatsapp.com
 *   ✅ Déclencheur onEdit(e) automatique et coloration intelligente des statuts
 */
export const APPS_SCRIPT_CODE_TEMPLATE = `/**
 * ==============================================================================
 * 🌸 ORYVEN MAROC - GOOGLE APPS SCRIPT WEBHOOK AUTOMATIQUE & DASHBOARD FINANCIER
 * ==============================================================================
 * Ce script reçoit les commandes en temps réel depuis le site Oryven, les classe
 * automatiquement dans les feuilles dédiées aux produits, et met à jour en direct
 * un TABLEAU DE BORD complet avec KPIs de volume et INDICATEURS FINANCIERS EN MAD :
 *
 * 💰 NOUVEAU - INDICATEURS FINANCIERS EN MAD :
 *   - Total MAD encaissé (Commandes Livrées)
 *   - Total MAD en cours de livraison (Expédié / En préparation)
 *   - Total MAD confirmé potentiel
 *   - Chiffre d'affaires livré PAR JOUR (Aujourd'hui, Hier, J-2... J-6)
 *   - Chiffre d'affaires livré PAR SEMAINE (Total 7 jours)
 *   - Chiffre d'affaires livré PAR PRODUIT (pour savoir quel produit rapporte le plus)
 *
 * 📱 NOUVEAU - COMPATIBILITÉ WHATSAPP MOBILE & DESKTOP :
 *   - Compatible smartphones (iPhone iOS & Android) et ordinateurs
 *   - Pas de code %20 ni %0A : texte propre avec sauts de ligne et émojis
 *
 * 📧 NOUVEAU - NOTIFICATIONS EMAIL AUTOMATIQUES :
 *   - Envoi immédiat d'un e-mail à Berradamohamed10@gmail.com à chaque commande reçue
 *   - Contient l'ensemble des coordonnées : Client, Téléphone, Ville, Adresse, Produit, Variantes, Montant MAD
 *   - Liens d'action rapide : WhatsApp direct, Appel téléphonique et accès au Google Sheet
 *
 * 📑 FEUILLES GÉRÉES AUTOMATIQUEMENT :
 *   📊 Tableau de bord (Onglet principal avec KPIs financiers & volume en direct)
 *   🚚 Export Livraison (Format officiel pour import direct plateforme de livraison)
 *   1. Bandeau
 *   2. Visière
 *   3. Tote Bag
 *   4. Chaussettes
 *   5. Hoodie
 *   6. Pack Trio
 *   7. Pack 4 Produits
 * ==============================================================================
 */

// Adresse email recevant les alertes instantanées de nouvelles commandes
var NOTIFICATION_EMAIL = "Berradamohamed10@gmail.com";

// Nom de la feuille d'export pour la plateforme de livraison
var DELIVERY_EXPORT_SHEET = "Export Livraison";

var PRODUCT_SHEETS = ["Bandeau", "Visière", "Tote Bag", "Chaussettes", "Hoodie", "Pack Trio", "Pack 4 Produits"];
var UNIT_PRODUCT_SHEETS = ["Bandeau", "Visière", "Tote Bag", "Chaussettes", "Hoodie"];
var PARAMS_SHEET_NAME = "Paramètres & Stock";
var ADS_SHEET_NAME = "Dépenses Ads";

// Composition des packs en produits unitaires (pour COGS et déduction automatique du stock)
var PACK_COMPOSITION = {
  "Pack Trio": { "Tote Bag": 1, "Bandeau": 2 },
  "Pack 4 Produits": { "Tote Bag": 1, "Visière": 1, "Bandeau": 2 }
};

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(10000);

  try {
    if (!e || !e.postData || !e.postData.contents) {
      return ContentService.createTextOutput(JSON.stringify({
        status: "error",
        message: "Aucune donnée reçue (payload vide)"
      })).setMimeType(ContentService.MimeType.JSON);
    }

    var rawData = e.postData.contents;
    var data = JSON.parse(rawData);

    // Support d'une commande unique ou d'une liste de commandes
    var orders = Array.isArray(data) ? data : [data];
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var results = [];

    // S'assurer que le tableau de bord et les feuilles existent
    ensureAllSheetsAndDashboard(ss);

    for (var i = 0; i < orders.length; i++) {
      var order = orders[i];
      var sheetName = determineSheetName(order);
      var sheet = ss.getSheetByName(sheetName);

      if (!sheet) {
        sheet = ss.insertSheet(sheetName);
        setupSheetHeaders(sheet);
      } else {
        if (sheet.getLastRow() === 0) {
          setupSheetHeaders(sheet);
        } else if (sheet.getLastRow() === 1 && sheet.getLastColumn() <= 12) {
          sheet.clear();
          setupSheetHeaders(sheet);
        }
      }

      // Formatage du numéro de téléphone marocain (+212)
      var cleanPhone = formatMoroccanPhone(order.phone);

      // Formule WhatsApp compatible mobile (iOS / Android) et desktop
      var waFormula = buildWhatsAppFormula(cleanPhone, order);

      // Extraction détaillée des colonnes
      var prodName = order.productName || extractProductName(order);
      var offer = order.offerTitle || extractOfferTitle(order);
      var qty = order.quantity || extractQuantity(order);
      var variants = order.variants || extractVariants(order);
      var priceFormatted = (order.totalAmount != null ? order.totalAmount + " DH" : "");
      var orderStatus = order.orderStatus || "Nouveau";
      var deliveryStatus = order.deliveryStatus || "En attente";

      // 14 colonnes ordonnées
      var rowData = [
        order.date || Utilities.formatDate(new Date(), "GMT+1", "dd/MM/yyyy HH:mm"),
        order.orderId || "",
        order.fullName || "",
        order.phone ? "'" + order.phone : "",
        order.city || "",
        order.address || "",
        prodName,
        offer,
        qty,
        variants,
        priceFormatted,
        orderStatus,
        deliveryStatus,
        waFormula
      ];

      sheet.appendRow(rowData);
      var lastRow = sheet.getLastRow();

      // Styliser la ligne insérée
      var dataRange = sheet.getRange(lastRow, 1, 1, 14);
      dataRange.setVerticalAlignment("middle");
      dataRange.setFontFamily("Arial");
      dataRange.setFontSize(10);
      dataRange.setWrap(true);

      // Centrage quantité et prix
      sheet.getRange(lastRow, 9).setHorizontalAlignment("center");
      sheet.getRange(lastRow, 11).setHorizontalAlignment("center");
      sheet.getRange(lastRow, 11).setFontWeight("bold");

      // Menus déroulants et styles pour Statut commande & Statut livraison
      var orderStatusCell = sheet.getRange(lastRow, 12);
      orderStatusCell.setHorizontalAlignment("center");
      orderStatusCell.setFontWeight("bold");
      orderStatusCell.setBackground("#E3F2FD");
      orderStatusCell.setFontColor("#1565C0");

      var deliveryStatusCell = sheet.getRange(lastRow, 13);
      deliveryStatusCell.setHorizontalAlignment("center");
      deliveryStatusCell.setFontWeight("bold");
      deliveryStatusCell.setBackground("#FFF8E1");
      deliveryStatusCell.setFontColor("#F57F17");

      // Cellule WhatsApp
      var waCell = sheet.getRange(lastRow, 14);
      waCell.setBackground("#E8F5E9");
      waCell.setFontColor("#1B5E20");
      waCell.setFontWeight("bold");
      waCell.setHorizontalAlignment("center");

      // 2. Préremplissage automatique dans la feuille "Export Livraison" pour la plateforme livreur
      try {
        appendOrderToDeliveryExport(ss, order);
      } catch (delivErr) {
        Logger.log("Erreur ajout Export Livraison: " + delivErr.toString());
      }

      results.push({
        orderId: order.orderId,
        sheet: sheetName,
        success: true
      });

      // Envoi automatique de la notification par email à Berradamohamed10@gmail.com
      try {
        if (NOTIFICATION_EMAIL) {
          sendOrderEmailNotification(order, NOTIFICATION_EMAIL);
        }
      } catch (mailErr) {
        Logger.log("Erreur lors de l'envoi de l'email de notification: " + mailErr.toString());
      }
    }

    // Actualiser le Tableau de bord avec les données en direct et le CA en MAD
    updateDashboardLive(ss);

    return ContentService.createTextOutput(JSON.stringify({
      status: "success",
      message: "Commande(s) enregistrée(s) avec succès dans Google Sheets",
      results: results
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Configure la ligne d'en-tête avec les 14 colonnes distinctes et les listes déroulantes
 */
function setupSheetHeaders(sheet) {
  var headers = [
    "Date",
    "N° commande",
    "Nom complet",
    "Téléphone",
    "Ville",
    "Adresse",
    "Produit",
    "Formule / Offre",
    "Quantité",
    "Variantes / Couleurs",
    "Prix Total (DH)",
    "Statut commande",
    "Statut livraison",
    "Confirmation WhatsApp"
  ];

  sheet.appendRow(headers);
  var headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange.setBackground("#7A283B");
  headerRange.setFontColor("#FFFFFF");
  headerRange.setFontWeight("bold");
  headerRange.setFontFamily("Arial");
  headerRange.setFontSize(11);
  headerRange.setHorizontalAlignment("center");
  headerRange.setVerticalAlignment("middle");
  sheet.setRowHeight(1, 40);

  // Figer la 1ère ligne
  sheet.setFrozenRows(1);

  // Largeurs optimisées des 14 colonnes
  sheet.setColumnWidth(1, 140);  // Date
  sheet.setColumnWidth(2, 150);  // N° commande
  sheet.setColumnWidth(3, 170);  // Nom complet
  sheet.setColumnWidth(4, 130);  // Téléphone
  sheet.setColumnWidth(5, 120);  // Ville
  sheet.setColumnWidth(6, 220);  // Adresse
  sheet.setColumnWidth(7, 180);  // Produit
  sheet.setColumnWidth(8, 170);  // Formule / Offre
  sheet.setColumnWidth(9, 90);   // Quantité
  sheet.setColumnWidth(10, 240); // Variantes / Couleurs
  sheet.setColumnWidth(11, 120); // Prix Total (DH)
  sheet.setColumnWidth(12, 155); // Statut commande
  sheet.setColumnWidth(13, 155); // Statut livraison
  sheet.setColumnWidth(14, 220); // Confirmation WhatsApp

  // Application des menus déroulants (Data Validation) sur toute la colonne
  var orderStatusRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(["Nouveau", "Confirmé", "Injoignable", "Annulé"], true)
    .setAllowInvalid(true)
    .build();
  sheet.getRange("L2:L1000").setDataValidation(orderStatusRule);

  var deliveryStatusRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(["En attente", "En préparation", "Expédié", "Livré", "Retour"], true)
    .setAllowInvalid(true)
    .build();
  sheet.getRange("M2:M1000").setDataValidation(deliveryStatusRule);
}

/**
 * Configure la feuille "Export Livraison" avec les 7 colonnes requises
 * par la plateforme de la société de livraison :
 * NUMERO DE COMMANDE | DESTINATAIRE | TELEPHONE | ADRESSE | PRIX | VILLE | COMMENTAIRE
 */
function setupDeliverySheetHeaders(sheet) {
  var headers = [
    "NUMERO DE COMMANDE",
    "DESTINATAIRE",
    "TELEPHONE",
    "ADRESSE",
    "PRIX",
    "VILLE",
    "COMMENTAIRE"
  ];

  sheet.appendRow(headers);
  var headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange.setBackground("#1E3A8A"); // Bleu sobre logistique
  headerRange.setFontColor("#FFFFFF");
  headerRange.setFontWeight("bold");
  headerRange.setFontFamily("Arial");
  headerRange.setFontSize(10);
  headerRange.setHorizontalAlignment("center");
  headerRange.setVerticalAlignment("middle");
  sheet.setRowHeight(1, 38);

  // Figer la 1ère ligne
  sheet.setFrozenRows(1);

  // Largeurs optimisées pour export CSV/Excel
  sheet.setColumnWidth(1, 180); // NUMERO DE COMMANDE
  sheet.setColumnWidth(2, 190); // DESTINATAIRE
  sheet.setColumnWidth(3, 140); // TELEPHONE
  sheet.setColumnWidth(4, 280); // ADRESSE
  sheet.setColumnWidth(5, 100); // PRIX
  sheet.setColumnWidth(6, 140); // VILLE
  sheet.setColumnWidth(7, 300); // COMMENTAIRE
}

/**
 * Ajoute une commande dans la feuille Export Livraison
 */
function appendOrderToDeliveryExport(ss, order) {
  var sheet = ss.getSheetByName(DELIVERY_EXPORT_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(DELIVERY_EXPORT_SHEET, 1);
    setupDeliverySheetHeaders(sheet);
  } else if (sheet.getLastRow() === 0) {
    setupDeliverySheetHeaders(sheet);
  }

  var prodName = order.productName || extractProductName(order);
  var offer = order.offerTitle || extractOfferTitle(order);
  var qty = order.quantity || extractQuantity(order);
  var variants = order.variants || extractVariants(order);
  var cleanPhone = formatMoroccanPhoneLocal(order.phone);
  var priceNum = parseAmount(order.totalAmount);

  var commentParts = [];
  if (prodName) commentParts.push(prodName);
  if (offer) commentParts.push("[" + offer + "]");
  if (qty && qty > 1) commentParts.push("Qté: " + qty);
  if (variants && variants !== "-") commentParts.push("Var: " + variants);

  var row = [
    order.orderId || "",
    order.fullName || "",
    cleanPhone,
    order.address || "",
    priceNum,
    order.city || "",
    commentParts.join(" - ")
  ];

  sheet.appendRow(row);
  var lastRow = sheet.getLastRow();

  var range = sheet.getRange(lastRow, 1, 1, 7);
  range.setVerticalAlignment("middle");
  range.setFontFamily("Arial");
  range.setFontSize(10);

  // Formatage texte pour le téléphone afin de conserver le 0 initial
  sheet.getRange(lastRow, 3).setNumberFormat("@");
  sheet.getRange(lastRow, 3).setHorizontalAlignment("center");

  // Formatage numérique du Prix pour calcul ou export direct plateforme
  sheet.getRange(lastRow, 5).setNumberFormat("#,##0");
  sheet.getRange(lastRow, 5).setFontWeight("bold");
  sheet.getRange(lastRow, 5).setHorizontalAlignment("center");

  sheet.getRange(lastRow, 6).setFontWeight("bold");
}

/**
 * Formate le téléphone pour les fiches transporteurs marocaines (format 06... ou 07...)
 */
function formatMoroccanPhoneLocal(phone) {
  if (!phone) return "";
  var clean = ("" + phone).replace(/[^0-9]/g, "");
  if (clean.indexOf("212") === 0) clean = "0" + clean.substring(3);
  else if (clean.indexOf("0") !== 0) clean = "0" + clean;
  return "'" + clean;
}

/**
 * Synchronise et importe toutes les commandes existantes dans "Export Livraison"
 */
function syncAllOrdersToDeliveryExport() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var delivSheet = ss.getSheetByName(DELIVERY_EXPORT_SHEET);
  if (!delivSheet) {
    delivSheet = ss.insertSheet(DELIVERY_EXPORT_SHEET, 1);
    setupDeliverySheetHeaders(delivSheet);
  } else if (delivSheet.getLastRow() === 0) {
    setupDeliverySheetHeaders(delivSheet);
  }

  var existingIds = {};
  var lastRow = delivSheet.getLastRow();
  if (lastRow > 1) {
    var existingData = delivSheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < existingData.length; i++) {
      var id = ("" + existingData[i][0]).trim();
      if (id) existingIds[id] = true;
    }
  }

  var count = 0;
  for (var p = 0; p < PRODUCT_SHEETS.length; p++) {
    var pSheet = ss.getSheetByName(PRODUCT_SHEETS[p]);
    if (!pSheet) continue;
    var pLast = pSheet.getLastRow();
    if (pLast <= 1) continue;

    var rows = pSheet.getRange(2, 1, pLast - 1, 14).getValues();
    for (var r = 0; r < rows.length; r++) {
      var rowData = rows[r];
      var orderId = ("" + (rowData[1] || "")).trim();
      if (!orderId || existingIds[orderId]) continue;

      var fullName = "" + (rowData[2] || "");
      var rawPhone = "" + (rowData[3] || "");
      var city = "" + (rowData[4] || "");
      var address = "" + (rowData[5] || "");
      var prod = "" + (rowData[6] || "");
      var offer = "" + (rowData[7] || "");
      var qty = rowData[8] || 1;
      var variants = "" + (rowData[9] || "");
      var priceNum = parseAmount(rowData[10]);

      var commentParts = [];
      if (prod) commentParts.push(prod);
      if (offer) commentParts.push("[" + offer + "]");
      if (qty && qty > 1) commentParts.push("Qté: " + qty);
      if (variants && variants !== "-") commentParts.push("Var: " + variants);

      var newRow = [
        orderId,
        fullName,
        formatMoroccanPhoneLocal(rawPhone),
        address,
        priceNum,
        city,
        commentParts.join(" - ")
      ];

      delivSheet.appendRow(newRow);
      var curRow = delivSheet.getLastRow();
      delivSheet.getRange(curRow, 1, 1, 7).setVerticalAlignment("middle").setFontFamily("Arial").setFontSize(10);
      delivSheet.getRange(curRow, 3).setNumberFormat("@").setHorizontalAlignment("center");
      delivSheet.getRange(curRow, 5).setNumberFormat("#,##0").setFontWeight("bold").setHorizontalAlignment("center");
      delivSheet.getRange(curRow, 6).setFontWeight("bold");

      existingIds[orderId] = true;
      count++;
    }
  }

  return count;
}

/**
 * Construit la formule WhatsApp propre.
 * Utilise api.whatsapp.com/send qui est universellement reconnu par Android & iOS
 * pour ouvrir directement l'application WhatsApp sans passer par une page web intermédiaire.
 */
function buildWhatsAppFormula(cleanPhone, order) {
  var pName = order.productName || extractProductName(order);
  var offer = order.offerTitle || extractOfferTitle(order);
  var variants = order.variants || extractVariants(order);
  var amount = (order.totalAmount != null ? order.totalAmount + " MAD" : "Paiement à la livraison");
  var clientName = order.fullName || "cher(e) client(e)";
  var orderNum = order.orderId || "";
  var addr = (order.address || "") + (order.city ? ", " + order.city : "");

  var lines = [
    '"Bonjour ' + escapeFormulaText(clientName) + ' ! 🌿"',
    'CHAR(10)',
    'CHAR(10)',
    '"C\\'est l\\'équipe Oryven Maroc concernant votre commande N° ' + escapeFormulaText(orderNum) + '."',
    'CHAR(10)',
    'CHAR(10)',
    '"📦 Commande : ' + escapeFormulaText(pName) + ' [' + escapeFormulaText(offer) + '] - Variantes : ' + escapeFormulaText(variants) + '"',
    'CHAR(10)',
    '"💰 Montant total : ' + escapeFormulaText(amount) + ' (Paiement à la livraison)"',
    'CHAR(10)',
    '"📍 Adresse de livraison : ' + escapeFormulaText(addr) + '"',
    'CHAR(10)',
    'CHAR(10)',
    '"Pouvez-vous s\\'il vous plaît nous confirmer cette commande afin de programmer l\\'expédition dès aujourd\\'hui ?"',
    'CHAR(10)',
    '"Merci pour votre confiance ! ✨"'
  ];

  return '=HYPERLINK("https://api.whatsapp.com/send?phone=' + cleanPhone + '&text=" & ENCODEURL(' + lines.join(" & ") + '); "📱 Confirmer sur WhatsApp")';
}

function escapeFormulaText(str) {
  if (!str) return "";
  return ("" + str).replace(/"/g, '""').replace(/\\r?\\n/g, ' ');
}

/**
 * Crée ou réinitialise le Tableau de bord avec indicateurs KPIs et calculs en direct
 */
function ensureAllSheetsAndDashboard(ss) {
  for (var i = 0; i < PRODUCT_SHEETS.length; i++) {
    var pSheet = ss.getSheetByName(PRODUCT_SHEETS[i]);
    if (!pSheet) {
      pSheet = ss.insertSheet(PRODUCT_SHEETS[i]);
      setupSheetHeaders(pSheet);
    }
  }

  // S'assurer que la feuille Export Livraison existe
  var delivSheet = ss.getSheetByName(DELIVERY_EXPORT_SHEET);
  if (!delivSheet) {
    delivSheet = ss.insertSheet(DELIVERY_EXPORT_SHEET, 1);
    setupDeliverySheetHeaders(delivSheet);
  }

  // S'assurer que l'onglet Paramètres & Stock existe (ne jamais écraser s'il existe déjà)
  var paramsSheet = ss.getSheetByName(PARAMS_SHEET_NAME);
  if (!paramsSheet) {
    paramsSheet = ss.insertSheet(PARAMS_SHEET_NAME);
    setupParamsSheet(paramsSheet);
  }

  // S'assurer que l'onglet Dépenses Ads existe (ne jamais écraser s'il existe déjà)
  var adsSheet = ss.getSheetByName(ADS_SHEET_NAME);
  if (!adsSheet) {
    adsSheet = ss.insertSheet(ADS_SHEET_NAME);
    setupAdsSheet(adsSheet, ss.getSpreadsheetTimeZone() || "GMT+1");
  }

  var dash = ss.getSheetByName("Tableau de bord");
  if (!dash) {
    dash = ss.insertSheet("Tableau de bord", 0);
    buildDashboardSheet(dash);
  } else {
    // Reconstruire automatiquement le Tableau de bord si ancien format (sans Bénéfice Net ni Stock)
    var expectedLastProdRow = 22 + PRODUCT_SHEETS.length - 1;
    var lastProdLabel = ("" + dash.getRange("A" + expectedLastProdRow).getValue()).trim();
    var qHeadRow = expectedLastProdRow + 4;
    var profitHeaderLabel = ("" + dash.getRange("J" + qHeadRow).getValue()).trim();
    if (lastProdLabel !== PRODUCT_SHEETS[PRODUCT_SHEETS.length - 1] || profitHeaderLabel.indexOf("Bénéfice Net") === -1) {
      buildDashboardSheet(dash);
    }
  }
}

/**
 * Normalise un nom de ville (minuscules, sans accents ni espaces superflus)
 */
function normalizeCityName(name) {
  if (!name) return "";
  var s = ("" + name).toLowerCase().trim();
  s = s.replace(/[àâäá]/g, "a")
       .replace(/[éèêë]/g, "e")
       .replace(/[îïí]/g, "i")
       .replace(/[ôöó]/g, "o")
       .replace(/[ùûüú]/g, "u")
       .replace(/[ç]/g, "c")
       .replace(/['’-]/g, " ")
       .replace(/\\s+/g, " ");
  return s;
}

/**
 * Crée l'onglet "Paramètres & Stock" modifiable par l'utilisateur (coûts gros, stock initial, tarifs villes)
 */
function setupParamsSheet(sheet) {
  sheet.clear();
  sheet.setTabColor("#0D47A1");

  // En-tête principal
  sheet.getRange("A1:D1").merge().setValue("⚙️ PARAMÈTRES FINANCIERS, COÛTS PRODUITS & STOCK INITIAL (MODIFIABLE)");
  sheet.getRange("A1:D1")
    .setBackground("#1E3A8A")
    .setFontColor("#FFFFFF")
    .setFontFamily("Arial")
    .setFontSize(11)
    .setFontWeight("bold")
    .setHorizontalAlignment("center")
    .setVerticalAlignment("middle");
  sheet.setRowHeight(1, 34);

  sheet.getRange("A2:D2").merge().setValue("💡 Modifiez uniquement les cellules jaunes : le Tableau de bord se recalcule automatiquement.");
  sheet.getRange("A2:D2")
    .setBackground("#EEF2FF")
    .setFontColor("#1E3A8A")
    .setFontSize(9.5)
    .setHorizontalAlignment("center")
    .setVerticalAlignment("middle");
  sheet.setRowHeight(2, 24);

  // SECTION A : COÛTS EN GROS & STOCK INITIAL (Lignes 4 à 9)
  sheet.getRange("A4:D4").merge().setValue("📦 A. COÛTS D'ACHAT EN GROS & STOCK INITIAL (PAR PRODUIT UNITAIRE)");
  styleSectionTitle(sheet.getRange("A4:D4"));

  sheet.getRange("A5:D5").setValues([["Produit", "Coût d'achat unitaire (MAD)", "Stock Initial (unités)", "Seuil Alerte Stock"]]);
  styleTableHeader(sheet.getRange("A5:D5"));

  var defaultProducts = [
    ["Bandeau", 0, 0, 10],
    ["Visière", 0, 0, 10],
    ["Tote Bag", 0, 0, 10],
    ["Chaussettes", 0, 0, 10],
    ["Hoodie", 0, 0, 5]
  ];
  sheet.getRange(6, 1, defaultProducts.length, 4).setValues(defaultProducts);
  sheet.getRange(6, 1, defaultProducts.length, 1).setFontWeight("bold").setBackground("#F9FAFB");
  sheet.getRange(6, 2, defaultProducts.length, 3)
    .setBackground("#FFF9C4")
    .setFontColor("#0D47A1")
    .setFontWeight("bold")
    .setHorizontalAlignment("center")
    .setNumberFormat("#,##0.##");

  // SECTION B : FRAIS DE LIVRAISON, RETOUR & EMBALLAGE (Lignes 12 à 18)
  sheet.getRange("A12:D12").merge().setValue("🚚 B. FRAIS DE LIVRAISON, RETOUR & EMBALLAGE (MAD)");
  styleSectionTitle(sheet.getRange("A12:D12"));

  sheet.getRange("A13:C13").setValues([["Paramètre", "Montant (MAD)", "Description"]]);
  sheet.getRange("C13:D13").merge();
  styleTableHeader(sheet.getRange("A13:D13"));

  var shippingRows = [
    ["Tarif Casablanca (MAD)", 18, "Livraison Casablanca & périphérie proche"],
    ["Tarif Grandes Villes (MAD)", 35, "Grandes villes du Maroc (Rabat, Marrakech, Tanger, Fès...)"],
    ["Tarif Villes Éloignées (MAD)", 45, "Villes du Sud et zones éloignées"],
    ["Frais Retour (MAD)", 0, "Colis refusé / retour (0 MAD = retour gratuit)"],
    ["Coût Emballage / Colis livré (MAD)", 0, "Sac / boîte / étiquette par commande livrée"]
  ];
  for (var sr = 0; sr < shippingRows.length; sr++) {
    var rowNum = 14 + sr;
    sheet.getRange("A" + rowNum).setValue(shippingRows[sr][0]).setFontWeight("bold").setBackground("#F9FAFB");
    sheet.getRange("B" + rowNum)
      .setValue(shippingRows[sr][1])
      .setBackground("#FFF9C4")
      .setFontColor("#0D47A1")
      .setFontWeight("bold")
      .setHorizontalAlignment("center")
      .setNumberFormat("#,##0.##");
    sheet.getRange("C" + rowNum + ":D" + rowNum).merge().setValue(shippingRows[sr][2]).setFontSize(9).setFontColor("#4B5563");
  }

  // SECTION C : CLASSIFICATION DES VILLES (Colonne F à G)
  sheet.getRange("F1:G1").merge().setValue("🗺️ C. CLASSIFICATION DES VILLES (MODIFIABLE)");
  styleSectionTitle(sheet.getRange("F1:G1"));

  sheet.getRange("F2:G2").setValues([["Ville", "Catégorie"]]);
  styleTableHeader(sheet.getRange("F2:G2"));

  var defaultCities = [
    ["Casablanca", "Casablanca"],
    ["Casa", "Casablanca"],
    ["Bouskoura", "Casablanca"],
    ["Dar Bouazza", "Casablanca"],
    ["Nouaceur", "Casablanca"],
    ["Tamaris", "Casablanca"],
    ["Mediouna", "Casablanca"],
    ["Ain Harrouda", "Casablanca"],
    ["Rabat", "Grande Ville"],
    ["Salé", "Grande Ville"],
    ["Témara", "Grande Ville"],
    ["Skhirat", "Grande Ville"],
    ["Kénitra", "Grande Ville"],
    ["Mohammedia", "Grande Ville"],
    ["Marrakech", "Grande Ville"],
    ["Tanger", "Grande Ville"],
    ["Fès", "Grande Ville"],
    ["Agadir", "Grande Ville"],
    ["Meknès", "Grande Ville"],
    ["Tétouan", "Grande Ville"],
    ["Oujda", "Grande Ville"],
    ["El Jadida", "Grande Ville"],
    ["Safi", "Grande Ville"],
    ["Settat", "Grande Ville"],
    ["Berrechid", "Grande Ville"],
    ["Béni Mellal", "Grande Ville"],
    ["Nador", "Grande Ville"],
    ["Khouribga", "Grande Ville"],
    ["Larache", "Grande Ville"],
    ["Khémisset", "Grande Ville"],
    ["Inezgane", "Grande Ville"],
    ["Ait Melloul", "Grande Ville"],
    ["Taza", "Grande Ville"],
    ["Essaouira", "Grande Ville"],
    ["Dakhla", "Ville Éloignée"],
    ["Laâyoune", "Ville Éloignée"],
    ["Guelmim", "Ville Éloignée"],
    ["Ouarzazate", "Ville Éloignée"],
    ["Errachidia", "Ville Éloignée"],
    ["Tan-Tan", "Ville Éloignée"],
    ["Smara", "Ville Éloignée"],
    ["Boujdour", "Ville Éloignée"],
    ["Tinghir", "Ville Éloignée"],
    ["Zagora", "Ville Éloignée"],
    ["Al Hoceïma", "Ville Éloignée"],
    ["Taroudant", "Ville Éloignée"],
    ["Tiznit", "Ville Éloignée"],
    ["Midelt", "Ville Éloignée"],
    ["Azilal", "Ville Éloignée"],
    ["Chefchaouen", "Ville Éloignée"],
    ["Ouazzane", "Ville Éloignée"],
    ["Sidi Kacem", "Ville Éloignée"],
    ["Sidi Slimane", "Ville Éloignée"],
    ["Youssoufia", "Ville Éloignée"],
    ["Guercif", "Ville Éloignée"],
    ["Taourirt", "Ville Éloignée"],
    ["Berkane", "Ville Éloignée"],
    ["Sidi Ifni", "Ville Éloignée"],
    ["Assilah", "Ville Éloignée"],
    ["Fnideq", "Ville Éloignée"],
    ["M'diq", "Ville Éloignée"],
    ["Martil", "Ville Éloignée"],
    ["Ben Guerir", "Ville Éloignée"],
    ["Kelaa des Sraghna", "Ville Éloignée"],
    ["Fquih Ben Salah", "Ville Éloignée"],
    ["Khénifra", "Ville Éloignée"],
    ["Ifrane", "Ville Éloignée"],
    ["Azrou", "Ville Éloignée"],
    ["Bouarfa", "Ville Éloignée"],
    ["Figuig", "Ville Éloignée"],
    ["Tata", "Ville Éloignée"]
  ];

  sheet.getRange(3, 6, defaultCities.length, 2).setValues(defaultCities);
  sheet.getRange(3, 6, defaultCities.length, 2).setBackground("#FFF9C4").setFontColor("#0D47A1");

  var catRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(["Casablanca", "Grande Ville", "Ville Éloignée"], true)
    .setAllowInvalid(false)
    .build();
  sheet.getRange("G3:G250").setDataValidation(catRule);

  // Largeurs de colonnes
  sheet.setColumnWidth(1, 220);
  sheet.setColumnWidth(2, 180);
  sheet.setColumnWidth(3, 170);
  sheet.setColumnWidth(4, 150);
  sheet.setColumnWidth(5, 30);
  sheet.setColumnWidth(6, 170);
  sheet.setColumnWidth(7, 150);

  sheet.getRange("A20:D20").merge().setValue("ℹ️ Note : toute ville non listée ci-contre est comptée par défaut comme « Grande Ville » (35 MAD). Ajoutez-la en colonne F/G pour ajuster son tarif.");
  sheet.getRange("A20:D20").setFontSize(9).setFontColor("#6B7280").setWrap(true);
}

/**
 * Crée l'onglet "Dépenses Ads" pour la saisie manuelle des dépenses publicitaires quotidiennes (en MAD)
 */
function setupAdsSheet(sheet, tz) {
  if (!tz) tz = "GMT+1";
  sheet.clear();
  sheet.setTabColor("#E65100");

  sheet.getRange("A1:D1").merge().setValue("📣 DÉPENSES PUBLICITAIRES (ADS) — SAISIE MANUELLE EN MAD");
  sheet.getRange("A1:D1")
    .setBackground("#E65100")
    .setFontColor("#FFFFFF")
    .setFontFamily("Arial")
    .setFontSize(11)
    .setFontWeight("bold")
    .setHorizontalAlignment("center")
    .setVerticalAlignment("middle");
  sheet.setRowHeight(1, 34);

  sheet.getRange("A2:D2").merge().setValue("💡 Saisissez vos dépenses en MAD (format date JJ/MM/AAAA). Plusieurs lignes pour la même date sont automatiquement additionnées.");
  sheet.getRange("A2:D2")
    .setBackground("#FFF3E0")
    .setFontColor("#BF360C")
    .setFontSize(9.5)
    .setHorizontalAlignment("center")
    .setVerticalAlignment("middle");
  sheet.setRowHeight(2, 24);

  sheet.getRange("A3:D3").setValues([["Date (JJ/MM/AAAA)", "Plateforme / Campagne", "Dépense Ads (MAD)", "Notes"]]);
  styleTableHeader(sheet.getRange("A3:D3"));
  sheet.setFrozenRows(3);

  // Pré-remplir les 7 derniers jours avec 0 MAD pour faciliter la saisie immédiate
  var now = new Date();
  var prefillRows = [];
  for (var i = 0; i < 7; i++) {
    var d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    prefillRows.push([Utilities.formatDate(d, tz, "dd/MM/yyyy"), "Meta Ads", 0, ""]);
  }
  sheet.getRange(4, 1, prefillRows.length, 4).setValues(prefillRows);
  sheet.getRange("A4:A1000").setNumberFormat("@").setHorizontalAlignment("center");
  sheet.getRange("C4:C1000").setNumberFormat("#,##0.##").setHorizontalAlignment("center").setFontWeight("bold");
  sheet.getRange(4, 3, prefillRows.length, 1).setBackground("#FFF9C4").setFontColor("#0D47A1");

  sheet.setColumnWidth(1, 150);
  sheet.setColumnWidth(2, 200);
  sheet.setColumnWidth(3, 160);
  sheet.setColumnWidth(4, 280);
}

/**
 * Lit les paramètres (coûts unitaires, stock initial, seuils, tarifs livraison, villes) depuis "Paramètres & Stock"
 */
function readParamsConfig(ss) {
  var config = {
    unitCost: { "Bandeau": 0, "Visière": 0, "Tote Bag": 0, "Chaussettes": 0, "Hoodie": 0 },
    initialStock: { "Bandeau": 0, "Visière": 0, "Tote Bag": 0, "Chaussettes": 0, "Hoodie": 0 },
    stockThreshold: { "Bandeau": 10, "Visière": 10, "Tote Bag": 10, "Chaussettes": 10, "Hoodie": 5 },
    shippingCasa: 18,
    shippingMajor: 35,
    shippingRemote: 45,
    returnFee: 0,
    packagingFee: 0,
    cityMap: {}
  };

  var pSheet = ss.getSheetByName(PARAMS_SHEET_NAME);
  if (!pSheet) return config;

  // Section A : lignes 6 à 10
  var prodData = pSheet.getRange("A6:D10").getValues();
  for (var i = 0; i < prodData.length; i++) {
    var name = ("" + (prodData[i][0] || "")).trim();
    if (!name) continue;
    config.unitCost[name] = parseAmount(prodData[i][1]);
    config.initialStock[name] = Math.max(0, Math.round(parseAmount(prodData[i][2])));
    config.stockThreshold[name] = Math.max(0, Math.round(parseAmount(prodData[i][3])));
  }

  // Section B : lignes 14 à 18
  var shipData = pSheet.getRange("B14:B18").getValues();
  config.shippingCasa = parseAmount(shipData[0][0]) || 18;
  config.shippingMajor = parseAmount(shipData[1][0]) || 35;
  config.shippingRemote = parseAmount(shipData[2][0]) || 45;
  config.returnFee = Math.max(0, parseAmount(shipData[3][0]));
  config.packagingFee = Math.max(0, parseAmount(shipData[4][0]));

  // Section C : villes (colonnes F et G à partir de ligne 3)
  var lastRow = pSheet.getLastRow();
  if (lastRow >= 3) {
    var cityRows = pSheet.getRange(3, 6, lastRow - 2, 2).getValues();
    for (var c = 0; c < cityRows.length; c++) {
      var cityKey = normalizeCityName(cityRows[c][0]);
      var cat = ("" + (cityRows[c][1] || "")).trim();
      if (cityKey && cat) {
        config.cityMap[cityKey] = cat;
      }
    }
  }

  return config;
}

/**
 * Retourne la catégorie & le frais de livraison selon la ville
 */
function getShippingInfo(cityRaw, params) {
  var key = normalizeCityName(cityRaw);
  var cat = params.cityMap[key];
  if (!cat) {
    if (key.indexOf("casa") !== -1) cat = "Casablanca";
    else cat = "Grande Ville";
  }
  var fee = params.shippingMajor;
  var shortCat = "GV";
  if (cat === "Casablanca") {
    fee = params.shippingCasa;
    shortCat = "Casa";
  } else if (cat === "Ville Éloignée") {
    fee = params.shippingRemote;
    shortCat = "Loin";
  }
  return { category: cat, shortLabel: shortCat, fee: fee };
}

/**
 * Lit les dépenses Ads par jour (clé "JJ/MM/AAAA") et le total global depuis "Dépenses Ads"
 */
function readAdsSpends(ss, tz) {
  var result = { byDate: {}, total: 0 };
  var adsSheet = ss.getSheetByName(ADS_SHEET_NAME);
  if (!adsSheet) return result;
  var lastRow = adsSheet.getLastRow();
  if (lastRow < 4) return result;

  var rows = adsSheet.getRange(4, 1, lastRow - 3, 3).getValues();
  for (var i = 0; i < rows.length; i++) {
    var dayKey = formatDateAsDayKey(rows[i][0], tz);
    var amount = parseAmount(rows[i][2]);
    if (amount <= 0) continue;
    result.total += amount;
    if (dayKey) {
      result.byDate[dayKey] = (result.byDate[dayKey] || 0) + amount;
    }
  }
  return result;
}

/**
 * Calcule le nombre de pièces unitaires contenues dans une ligne commande (gère aussi les Packs)
 */
function getOrderUnitPieces(sheetName, rawQty, amount) {
  var qtyNum = parseInt(rawQty, 10);
  if (isNaN(qtyNum) || qtyNum <= 0) qtyNum = 1;
  // Sécurité : si une ancienne ligne test de Pack 4 Produits indique qty=4 pour 1 seul pack (<1200 MAD), on compte 1 pack
  if (sheetName === "Pack 4 Produits" && qtyNum === 4 && amount > 0 && amount <= 1200) {
    qtyNum = 1;
  }
  if (PACK_COMPOSITION[sheetName]) {
    var res = {};
    var comp = PACK_COMPOSITION[sheetName];
    for (var k in comp) {
      if (comp.hasOwnProperty(k)) {
        res[k] = comp[k] * qtyNum;
      }
    }
    return { isPack: true, units: res };
  }
  var single = {};
  if (UNIT_PRODUCT_SHEETS.indexOf(sheetName) !== -1) {
    single[sheetName] = qtyNum;
  }
  return { isPack: false, units: single };
}

/**
 * Construit l'interface complète du Tableau de bord avec sections Volume et FINANCES (MAD)
 */
function buildDashboardSheet(sheet) {
  sheet.clear();
  sheet.setTabColor("#7A283B");
  sheet.setHiddenGridlines(false);

  // 1. En-tête Principal
  sheet.getRange("A1:N2").merge();
  var mainTitle = sheet.getRange("A1");
  mainTitle.setValue("🌸 ORYVEN MAROC — TABLEAU DE BORD COMMANDES & CHIFFRE D'AFFAIRES (MAD)");
  mainTitle.setBackground("#7A283B");
  mainTitle.setFontColor("#FFFFFF");
  mainTitle.setFontFamily("Arial");
  mainTitle.setFontSize(14);
  mainTitle.setFontWeight("bold");
  mainTitle.setHorizontalAlignment("center");
  mainTitle.setVerticalAlignment("middle");

  sheet.getRange("A3:N3").merge();
  var subTitle = sheet.getRange("A3");
  subTitle.setValue("⚡ Suivi automatique en direct • Chiffre d'affaires encaissé en MAD, colis du jour et de la semaine");
  subTitle.setBackground("#531B28");
  subTitle.setFontColor("#E0D2D6");
  subTitle.setFontFamily("Arial");
  subTitle.setFontSize(10);
  subTitle.setHorizontalAlignment("center");
  subTitle.setVerticalAlignment("middle");

  // 2. BLOCS KPI VOLUME (Lignes 5 à 7)
  var kpiConfigs = [
    { labelRange: "A5:B5", valRange: "A6:B7", label: "TOTAL COMMANDES", bg: "#F8F9FA", textCol: "#212529" },
    { labelRange: "C5:D5", valRange: "C6:D7", label: "COMMANDES CONFIRMÉES", bg: "#E8F5E9", textCol: "#2E7D32" },
    { labelRange: "E5:F5", valRange: "E6:F7", label: "COMMANDES LIVRÉES", bg: "#C8E6C9", textCol: "#1B5E20" },
    { labelRange: "G5:H5", valRange: "G6:H7", label: "EN COURS (PRÉPA / EXPÉDIÉ)", bg: "#E3F2FD", textCol: "#1565C0" },
    { labelRange: "I5:J5", valRange: "I6:J7", label: "ANNULÉES / INJOIGNABLE", bg: "#FFEBEE", textCol: "#C62828" },
    { labelRange: "K5:L5", valRange: "K6:L7", label: "RETOURS", bg: "#FCE4EC", textCol: "#AD1457" },
    { labelRange: "M5:N5", valRange: "M6:N7", label: "TAUX DE LIVRAISON", bg: "#EDE7F6", textCol: "#4527A0" }
  ];

  for (var k = 0; k < kpiConfigs.length; k++) {
    var item = kpiConfigs[k];
    sheet.getRange(item.labelRange).merge().setValue(item.label);
    var lbl = sheet.getRange(item.labelRange);
    lbl.setBackground(item.bg);
    lbl.setFontColor(item.textCol);
    lbl.setFontSize(8.5);
    lbl.setFontWeight("bold");
    lbl.setHorizontalAlignment("center");
    lbl.setVerticalAlignment("middle");

    sheet.getRange(item.valRange).merge();
    var val = sheet.getRange(item.valRange);
    val.setBackground(item.bg);
    val.setFontColor(item.textCol);
    val.setFontSize(16);
    val.setFontWeight("bold");
    val.setHorizontalAlignment("center");
    val.setVerticalAlignment("middle");
    val.setValue("0");
  }

  // 3. BLOCS FINANCIERS EN MAD (Lignes 8 à 10)
  var financeConfigs = [
    {
      labelRange: "A8:C8",
      valRange: "A9:C10",
      label: "💰 TOTAL ENCAISSÉ (LIVRÉ)",
      sub: "Argent réel en poche",
      bg: "#1B5E20",
      textCol: "#FFFFFF"
    },
    {
      labelRange: "D8:F8",
      valRange: "D9:F10",
      label: "🚚 CA EN COURS DE LIVRAISON",
      sub: "Colis expédiés / en prépa",
      bg: "#0D47A1",
      textCol: "#FFFFFF"
    },
    {
      labelRange: "G8:I8",
      valRange: "G9:I10",
      label: "🎯 CA CONFIRMÉ TOTAL",
      sub: "Potentiel commandes validées",
      bg: "#4A148C",
      textCol: "#FFFFFF"
    },
    {
      labelRange: "J8:N8",
      valRange: "J9:N10",
      label: "📅 CA ENCAISSÉ CETTE SEMAINE (7J)",
      sub: "Gains des 7 derniers jours",
      bg: "#E65100",
      textCol: "#FFFFFF"
    }
  ];

  for (var f = 0; f < financeConfigs.length; f++) {
    var fItem = financeConfigs[f];
    sheet.getRange(fItem.labelRange).merge().setValue(fItem.label);
    var fLbl = sheet.getRange(fItem.labelRange);
    fLbl.setBackground(fItem.bg);
    fLbl.setFontColor(fItem.textCol);
    fLbl.setFontSize(9.5);
    fLbl.setFontWeight("bold");
    fLbl.setHorizontalAlignment("center");
    fLbl.setVerticalAlignment("middle");

    sheet.getRange(fItem.valRange).merge();
    var fVal = sheet.getRange(fItem.valRange);
    fVal.setBackground(fItem.bg);
    fVal.setFontColor("#FFFFFF");
    fVal.setFontSize(18);
    fVal.setFontWeight("bold");
    fVal.setHorizontalAlignment("center");
    fVal.setVerticalAlignment("middle");
    fVal.setValue("0 MAD");
  }

  // 4. TABLEAU 1 : STATUTS DE COMMANDE (Ligne 12 à 17, Colonnes A à E)
  sheet.getRange("A12:E12").merge().setValue("📦 1. RÉPARTITION PAR STATUT DE COMMANDE");
  styleSectionTitle(sheet.getRange("A12:E12"));

  sheet.getRange("A13").setValue("Statut Commande");
  sheet.getRange("B13").setValue("Nombre");
  sheet.getRange("C13").setValue("% Total");
  sheet.getRange("D13:E13").merge().setValue("Action recommandée");
  styleTableHeader(sheet.getRange("A13:E13"));

  var orderStatuses = [
    { name: "Nouveau", action: "Contacter rapidement sur WhatsApp", bg: "#E3F2FD", col: "#1565C0" },
    { name: "Confirmé", action: "Préparer le colis en stock", bg: "#E8F5E9", col: "#2E7D32" },
    { name: "Injoignable", action: "Relancer dans 2 heures / WhatsApp", bg: "#FFF3E0", col: "#E65100" },
    { name: "Annulé", action: "Archiver la commande", bg: "#FFEBEE", col: "#C62828" }
  ];

  for (var os = 0; os < orderStatuses.length; os++) {
    var r = 14 + os;
    var st = orderStatuses[os];
    sheet.getRange("A" + r).setValue(st.name).setFontWeight("bold").setFontColor(st.col).setBackground(st.bg);
    sheet.getRange("B" + r).setValue(0).setHorizontalAlignment("center").setFontWeight("bold");
    sheet.getRange("C" + r).setValue("0%").setHorizontalAlignment("center");
    sheet.getRange("D" + r + ":E" + r).merge().setValue(st.action).setFontSize(9).setFontColor("#555555");
    sheet.setRowHeight(r, 26);
  }

  // 5. TABLEAU 2 : STATUTS DE LIVRAISON (Ligne 12 à 18, Colonnes G à N)
  sheet.getRange("G12:N12").merge().setValue("🚚 2. RÉPARTITION PAR STATUT DE LIVRAISON");
  styleSectionTitle(sheet.getRange("G12:N12"));

  sheet.getRange("G13").setValue("Statut Livraison");
  sheet.getRange("H13").setValue("Colis");
  sheet.getRange("I13").setValue("% Total");
  sheet.getRange("J13:N13").merge().setValue("Suivi Livreur / Logistique");
  styleTableHeader(sheet.getRange("G13:N13"));

  var deliveryStatuses = [
    { name: "En attente", desc: "Commande en attente de validation client", bg: "#FFF8E1", col: "#F57F17" },
    { name: "En préparation", desc: "Colis en emballage au dépôt", bg: "#FFFDE7", col: "#F9A825" },
    { name: "Expédié", desc: "Colis remis à la société de livraison", bg: "#E3F2FD", col: "#1565C0" },
    { name: "Livré", desc: "Paiement encaissé avec succès", bg: "#E8F5E9", col: "#2E7D32" },
    { name: "Retour", desc: "Refus / Échec livraison (retour dépôt)", bg: "#FCE4EC", col: "#AD1457" }
  ];

  for (var ds = 0; ds < deliveryStatuses.length; ds++) {
    var rowDel = 14 + ds;
    var dSt = deliveryStatuses[ds];
    sheet.getRange("G" + rowDel).setValue(dSt.name).setFontWeight("bold").setFontColor(dSt.col).setBackground(dSt.bg);
    sheet.getRange("H" + rowDel).setValue(0).setHorizontalAlignment("center").setFontWeight("bold");
    sheet.getRange("I" + rowDel).setValue("0%").setHorizontalAlignment("center");
    sheet.getRange("J" + rowDel + ":N" + rowDel).merge().setValue(dSt.desc).setFontSize(9).setFontColor("#555555");
    sheet.setRowHeight(rowDel, 26);
  }

  // 6. TABLEAU 3 : PERFORMANCE & REVENUS PAR PRODUIT (Ligne 20)
  sheet.getRange("A20:I20").merge().setValue("🏷️ 3. PERFORMANCE & CHIFFRE D'AFFAIRES PAR PRODUIT (FEUILLES)");
  styleSectionTitle(sheet.getRange("A20:I20"));

  var prodHeaders = ["Feuille Produit", "Total", "Confirmées", "Livrées", "En Attente", "Annulées", "Taux Livraison", "CA Livré (MAD)"];
  var prodCols = ["A21", "B21", "C21", "D21", "E21", "F21", "G21", "H21:I21"];
  for (var ph = 0; ph < prodHeaders.length; ph++) {
    if (ph === 7) {
      sheet.getRange(prodCols[ph]).merge().setValue(prodHeaders[ph]);
    } else {
      sheet.getRange(prodCols[ph]).setValue(prodHeaders[ph]);
    }
  }
  styleTableHeader(sheet.getRange("A21:I21"));

  for (var p = 0; p < PRODUCT_SHEETS.length; p++) {
    var pRow = 22 + p;
    var shName = PRODUCT_SHEETS[p];
    sheet.getRange("A" + pRow).setValue(shName).setFontWeight("bold");
    sheet.getRange("B" + pRow).setValue(0).setHorizontalAlignment("center");
    sheet.getRange("C" + pRow).setValue(0).setHorizontalAlignment("center");
    sheet.getRange("D" + pRow).setValue(0).setHorizontalAlignment("center");
    sheet.getRange("E" + pRow).setValue(0).setHorizontalAlignment("center");
    sheet.getRange("F" + pRow).setValue(0).setHorizontalAlignment("center");
    sheet.getRange("G" + pRow).setValue("0.0%").setHorizontalAlignment("center");
    sheet.getRange("H" + pRow + ":I" + pRow).merge().setValue("0 MAD").setHorizontalAlignment("center").setFontWeight("bold").setBackground("#E8F5E9").setFontColor("#1B5E20");
    sheet.setRowHeight(pRow, 25);
  }

  // Ligne Total Produits
  var totalPRow = 22 + PRODUCT_SHEETS.length;
  sheet.getRange("A" + totalPRow).setValue("TOTAL GLOBAL").setFontWeight("bold").setBackground("#F0F0F0");
  sheet.getRange("B" + totalPRow).setValue(0).setFontWeight("bold").setHorizontalAlignment("center").setBackground("#F0F0F0");
  sheet.getRange("C" + totalPRow).setValue(0).setFontWeight("bold").setHorizontalAlignment("center").setBackground("#F0F0F0");
  sheet.getRange("D" + totalPRow).setValue(0).setFontWeight("bold").setHorizontalAlignment("center").setBackground("#F0F0F0");
  sheet.getRange("E" + totalPRow).setValue(0).setFontWeight("bold").setHorizontalAlignment("center").setBackground("#F0F0F0");
  sheet.getRange("F" + totalPRow).setValue(0).setFontWeight("bold").setHorizontalAlignment("center").setBackground("#F0F0F0");
  sheet.getRange("G" + totalPRow).setValue("0.0%").setFontWeight("bold").setHorizontalAlignment("center").setBackground("#F0F0F0");
  sheet.getRange("H" + totalPRow + ":I" + totalPRow).merge().setValue("0 MAD").setFontWeight("bold").setHorizontalAlignment("center").setBackground("#C8E6C9").setFontColor("#1B5E20");

  // 7. TABLEAU 4 : SUIVI QUOTIDIEN, DÉPENSES & BÉNÉFICE NET (7 DERNIERS JOURS)
  var qStart = totalPRow + 2;
  sheet.getRange("A" + qStart + ":N" + qStart).merge().setValue("📅 4. SUIVI QUOTIDIEN, DÉPENSES & BÉNÉFICE NET (7 DERNIERS JOURS)");
  styleSectionTitle(sheet.getRange("A" + qStart + ":N" + qStart));

  var qHeadRow = qStart + 1;
  sheet.getRange("A" + qHeadRow).setValue("Jour / Date");
  sheet.getRange("B" + qHeadRow).setValue("Créées");
  sheet.getRange("C" + qHeadRow).setValue("Confirmées");
  sheet.getRange("D" + qHeadRow).setValue("Livrées");
  sheet.getRange("E" + qHeadRow).setValue("Retours");
  sheet.getRange("F" + qHeadRow).setValue("CA Livré (MAD)");
  sheet.getRange("G" + qHeadRow).setValue("Coût Produits (MAD)");
  sheet.getRange("H" + qHeadRow).setValue("Livraison & Emb. (MAD)");
  sheet.getRange("I" + qHeadRow).setValue("Dépenses Ads (MAD)");
  sheet.getRange("J" + qHeadRow + ":K" + qHeadRow).merge().setValue("Bénéfice Net (MAD)");
  sheet.getRange("L" + qHeadRow + ":N" + qHeadRow).merge().setValue("Marge / Détail Livraisons");
  styleTableHeader(sheet.getRange("A" + qHeadRow + ":N" + qHeadRow));

  var daysBack = [
    { label: "Aujourd'hui", offset: 0 },
    { label: "Hier", offset: 1 },
    { label: "J - 2", offset: 2 },
    { label: "J - 3", offset: 3 },
    { label: "J - 4", offset: 4 },
    { label: "J - 5", offset: 5 },
    { label: "J - 6", offset: 6 }
  ];

  var tz = sheet.getParent().getSpreadsheetTimeZone() || "GMT+1";
  for (var d = 0; d < daysBack.length; d++) {
    var dayRow = qHeadRow + 1 + d;
    var dayItem = daysBack[d];
    var targetDate = new Date();
    targetDate.setDate(targetDate.getDate() - dayItem.offset);
    var dateLabelStr = Utilities.formatDate(targetDate, tz, "dd/MM/yyyy");

    sheet.getRange("A" + dayRow).setValue(dayItem.label + " (" + dateLabelStr + ")").setFontWeight(dayItem.offset === 0 ? "bold" : "normal");
    sheet.getRange("B" + dayRow).setValue(0).setHorizontalAlignment("center").setFontWeight("bold");
    sheet.getRange("C" + dayRow).setValue(0).setHorizontalAlignment("center");
    sheet.getRange("D" + dayRow).setValue(0).setHorizontalAlignment("center").setFontWeight("bold");
    sheet.getRange("E" + dayRow).setValue(0).setHorizontalAlignment("center").setFontColor("#AD1457");
    sheet.getRange("F" + dayRow).setValue("0 MAD").setHorizontalAlignment("center").setFontWeight("bold").setBackground("#F1F8E9").setFontColor("#1B5E20");
    sheet.getRange("G" + dayRow).setValue("0 MAD").setHorizontalAlignment("center").setFontColor("#374151");
    sheet.getRange("H" + dayRow).setValue("0 MAD").setHorizontalAlignment("center").setFontColor("#374151");
    sheet.getRange("I" + dayRow).setValue("0 MAD").setHorizontalAlignment("center").setFontColor("#BF360C");
    sheet.getRange("J" + dayRow + ":K" + dayRow).merge().setValue("0 MAD").setHorizontalAlignment("center").setFontWeight("bold").setBackground("#E8F5E9").setFontColor("#1B5E20");
    sheet.getRange("L" + dayRow + ":N" + dayRow).merge().setValue("-").setFontSize(9).setFontColor("#555555");
    sheet.setRowHeight(dayRow, 24);
  }

  // Ligne Total 7 derniers jours (Semaine)
  var weekTotalRow = qHeadRow + 1 + daysBack.length;
  sheet.getRange("A" + weekTotalRow).setValue("TOTAL SEMAINE (7J)").setFontWeight("bold").setBackground("#FFF3E0").setFontColor("#E65100");
  sheet.getRange("B" + weekTotalRow).setValue(0).setFontWeight("bold").setHorizontalAlignment("center").setBackground("#FFF3E0");
  sheet.getRange("C" + weekTotalRow).setValue(0).setFontWeight("bold").setHorizontalAlignment("center").setBackground("#FFF3E0");
  sheet.getRange("D" + weekTotalRow).setValue(0).setFontWeight("bold").setHorizontalAlignment("center").setBackground("#FFF3E0");
  sheet.getRange("E" + weekTotalRow).setValue(0).setFontWeight("bold").setHorizontalAlignment("center").setBackground("#FFF3E0").setFontColor("#AD1457");
  sheet.getRange("F" + weekTotalRow).setValue("0 MAD").setFontWeight("bold").setHorizontalAlignment("center").setBackground("#FFE0B2").setFontColor("#1B5E20");
  sheet.getRange("G" + weekTotalRow).setValue("0 MAD").setFontWeight("bold").setHorizontalAlignment("center").setBackground("#FFF3E0");
  sheet.getRange("H" + weekTotalRow).setValue("0 MAD").setFontWeight("bold").setHorizontalAlignment("center").setBackground("#FFF3E0");
  sheet.getRange("I" + weekTotalRow).setValue("0 MAD").setFontWeight("bold").setHorizontalAlignment("center").setBackground("#FFF3E0").setFontColor("#BF360C");
  sheet.getRange("J" + weekTotalRow + ":K" + weekTotalRow).merge().setValue("0 MAD").setFontWeight("bold").setHorizontalAlignment("center").setBackground("#FFE0B2").setFontColor("#1B5E20").setFontSize(11);
  sheet.getRange("L" + weekTotalRow + ":N" + weekTotalRow).merge().setValue("Bénéfice net sur les 7 derniers jours").setFontSize(9).setFontWeight("bold").setFontColor("#E65100").setBackground("#FFF3E0");
  sheet.setRowHeight(weekTotalRow, 28);

  // 8. TABLEAU 5 : SUIVI DU STOCK & RETOURS (AVEC DÉDUCTION AUTO DES PACKS)
  var stockStart = weekTotalRow + 2;
  sheet.getRange("A" + stockStart + ":N" + stockStart).merge().setValue("📦 5. SUIVI DU STOCK & RETOURS (DÉDUCTION AUTO DES PACKS • RETOURS RÉINTÉGRÉS)");
  styleSectionTitle(sheet.getRange("A" + stockStart + ":N" + stockStart));

  var stockHeadRow = stockStart + 1;
  sheet.getRange("A" + stockHeadRow).setValue("Produit");
  sheet.getRange("B" + stockHeadRow).setValue("Stock Initial");
  sheet.getRange("C" + stockHeadRow).setValue("Livré (Unitaire)");
  sheet.getRange("D" + stockHeadRow).setValue("Déduit Packs");
  sheet.getRange("E" + stockHeadRow).setValue("Total Sorties");
  sheet.getRange("F" + stockHeadRow).setValue("En Cours");
  sheet.getRange("G" + stockHeadRow).setValue("Retours (+Stock)");
  sheet.getRange("H" + stockHeadRow).setValue("Stock Dispo");
  sheet.getRange("I" + stockHeadRow).setValue("Valeur Stock");
  sheet.getRange("J" + stockHeadRow).setValue("Taux Retour");
  sheet.getRange("K" + stockHeadRow + ":N" + stockHeadRow).merge().setValue("Statut Stock");
  styleTableHeader(sheet.getRange("A" + stockHeadRow + ":N" + stockHeadRow));

  for (var u = 0; u < UNIT_PRODUCT_SHEETS.length; u++) {
    var sRow = stockHeadRow + 1 + u;
    sheet.getRange("A" + sRow).setValue(UNIT_PRODUCT_SHEETS[u]).setFontWeight("bold");
    sheet.getRange("B" + sRow + ":G" + sRow).setValue(0).setHorizontalAlignment("center");
    sheet.getRange("G" + sRow).setFontColor("#AD1457");
    sheet.getRange("H" + sRow).setValue(0).setHorizontalAlignment("center").setFontWeight("bold").setBackground("#E8F5E9").setFontColor("#1B5E20");
    sheet.getRange("I" + sRow).setValue("0 MAD").setHorizontalAlignment("center").setFontWeight("bold");
    sheet.getRange("J" + sRow).setValue("0.0%").setHorizontalAlignment("center");
    sheet.getRange("K" + sRow + ":N" + sRow).merge().setValue("-").setHorizontalAlignment("center").setFontWeight("bold").setFontSize(9.5);
    sheet.setRowHeight(sRow, 25);
  }

  var stockTotalRow = stockHeadRow + 1 + UNIT_PRODUCT_SHEETS.length;
  sheet.getRange("A" + stockTotalRow).setValue("TOTAL UNITÉS").setFontWeight("bold").setBackground("#F0F0F0");
  sheet.getRange("B" + stockTotalRow + ":H" + stockTotalRow).setValue(0).setFontWeight("bold").setHorizontalAlignment("center").setBackground("#F0F0F0");
  sheet.getRange("I" + stockTotalRow).setValue("0 MAD").setFontWeight("bold").setHorizontalAlignment("center").setBackground("#C8E6C9").setFontColor("#1B5E20");
  sheet.getRange("J" + stockTotalRow).setValue("0.0%").setFontWeight("bold").setHorizontalAlignment("center").setBackground("#F0F0F0");
  sheet.getRange("K" + stockTotalRow + ":N" + stockTotalRow).merge().setValue("Configurez stocks & coûts dans « Paramètres & Stock »").setHorizontalAlignment("center").setFontSize(9).setFontColor("#4B5563").setBackground("#F0F0F0");
  sheet.setRowHeight(stockTotalRow, 26);

  // 9. TABLEAU 6 : BILAN RENTABILITÉ GLOBAL (TOUTES COMMANDES)
  var bilanStart = stockTotalRow + 2;
  sheet.getRange("A" + bilanStart + ":I" + bilanStart).merge().setValue("💰 6. BILAN RENTABILITÉ GLOBAL (TOUTES COMMANDES LIVRÉES)");
  styleSectionTitle(sheet.getRange("A" + bilanStart + ":I" + bilanStart));

  var bilanHeadRow = bilanStart + 1;
  sheet.getRange("A" + bilanHeadRow + ":C" + bilanHeadRow).merge().setValue("Indicateur Financier");
  sheet.getRange("D" + bilanHeadRow + ":E" + bilanHeadRow).merge().setValue("Montant (MAD)");
  sheet.getRange("F" + bilanHeadRow + ":I" + bilanHeadRow).merge().setValue("Détail");
  styleTableHeader(sheet.getRange("A" + bilanHeadRow + ":I" + bilanHeadRow));

  var bilanLabels = [
    ["(+) CA Total Livré", "0 MAD", "Somme des commandes en statut Livré", "#E8F5E9", "#1B5E20"],
    ["(-) Coût Produits Livrés (COGS)", "0 MAD", "Calculé depuis « Paramètres & Stock » (Packs déduits)", "#F9FAFB", "#374151"],
    ["(-) Frais Livraison & Emballage", "0 MAD", "Casablanca 18 / Grandes villes 35 / Éloignées 45 MAD", "#F9FAFB", "#374151"],
    ["(-) Frais Retours", "0 MAD", "0 MAD si retours gratuits", "#F9FAFB", "#374151"],
    ["(-) Total Dépenses Ads", "0 MAD", "Toutes les lignes de l'onglet « Dépenses Ads »", "#FFF3E0", "#BF360C"],
    ["(=) BÉNÉFICE NET GLOBAL", "0 MAD", "Marge nette : 0.0%", "#C8E6C9", "#1B5E20"]
  ];

  for (var bl = 0; bl < bilanLabels.length; bl++) {
    var bRow = bilanHeadRow + 1 + bl;
    var isFinal = (bl === bilanLabels.length - 1);
    sheet.getRange("A" + bRow + ":C" + bRow).merge().setValue(bilanLabels[bl][0]).setFontWeight("bold").setBackground(bilanLabels[bl][3]).setFontColor(bilanLabels[bl][4]);
    sheet.getRange("D" + bRow + ":E" + bRow).merge().setValue(bilanLabels[bl][1]).setHorizontalAlignment("center").setFontWeight("bold").setFontSize(isFinal ? 12 : 10).setBackground(bilanLabels[bl][3]).setFontColor(bilanLabels[bl][4]);
    sheet.getRange("F" + bRow + ":I" + bRow).merge().setValue(bilanLabels[bl][2]).setFontSize(9).setFontColor("#4B5563").setBackground(isFinal ? bilanLabels[bl][3] : "#FFFFFF");
    sheet.setRowHeight(bRow, isFinal ? 30 : 25);
  }

  // Ajustement des largeurs de colonnes pour le Dashboard
  sheet.setColumnWidth(1, 185); // A
  sheet.setColumnWidth(2, 95);  // B
  sheet.setColumnWidth(3, 105); // C
  sheet.setColumnWidth(4, 95);  // D
  sheet.setColumnWidth(5, 90);  // E
  sheet.setColumnWidth(6, 115); // F
  sheet.setColumnWidth(7, 130); // G
  sheet.setColumnWidth(8, 125); // H
  sheet.setColumnWidth(9, 120); // I
  sheet.setColumnWidth(10, 105); // J
  sheet.setColumnWidth(11, 105); // K
  sheet.setColumnWidth(12, 130); // L
  sheet.setColumnWidth(13, 130); // M
  sheet.setColumnWidth(14, 130); // N

  // Remplir immédiatement avec les vraies données
  updateDashboardLive(sheet.getParent());
}

/**
 * Calcule et actualise en direct tous les indicateurs du Tableau de bord (Volume & Finances MAD).
 */
function updateDashboardLive(ss) {
  if (!ss) ss = SpreadsheetApp.getActiveSpreadsheet();
  var dash = ss.getSheetByName("Tableau de bord");
  if (!dash) return;

  var tz = ss.getSpreadsheetTimeZone() || "GMT+1";
  var params = readParamsConfig(ss);
  var ads = readAdsSpends(ss, tz);

  var totalOrders = 0;
  var orderStatusCounts = { "Nouveau": 0, "Confirmé": 0, "Injoignable": 0, "Annulé": 0 };
  var deliveryStatusCounts = { "En attente": 0, "En préparation": 0, "Expédié": 0, "Livré": 0, "Retour": 0 };
  var productStats = {};

  // Stock par produit unitaire (avec déduction automatique des Packs Trio & Pack 4 Produits)
  var stockStats = {};
  for (var uInit = 0; uInit < UNIT_PRODUCT_SHEETS.length; uInit++) {
    stockStats[UNIT_PRODUCT_SHEETS[uInit]] = {
      deliveredUnit: 0,
      deliveredPack: 0,
      inProgress: 0,
      returned: 0
    };
  }

  var totalDeliveredRevenue = 0;   // CA Livré (encaissé en poche)
  var totalInProgressRevenue = 0;  // CA En cours (Expédié + En préparation)
  var totalConfirmedRevenue = 0;   // CA Confirmé total
  var weeklyDeliveredRevenue = 0;  // CA Livré des 7 derniers jours

  // Coûts globaux pour Bilan Rentabilité
  var globalCogs = 0;
  var globalShippingPack = 0;
  var globalReturnFees = 0;
  var globalShipCasa = 0, globalShipMajor = 0, globalShipRemote = 0;

  // 7 derniers jours glissants au format JJ/MM/AAAA
  var daysBack = [
    { label: "Aujourd'hui", offset: 0 },
    { label: "Hier", offset: 1 },
    { label: "J - 2", offset: 2 },
    { label: "J - 3", offset: 3 },
    { label: "J - 4", offset: 4 },
    { label: "J - 5", offset: 5 },
    { label: "J - 6", offset: 6 }
  ];

  var dailyCounts = [0, 0, 0, 0, 0, 0, 0];
  var dailyConfirmed = [0, 0, 0, 0, 0, 0, 0];
  var dailyDelivered = [0, 0, 0, 0, 0, 0, 0];
  var dailyReturns = [0, 0, 0, 0, 0, 0, 0];
  var dailyRevenue = [0, 0, 0, 0, 0, 0, 0];
  var dailyCogs = [0, 0, 0, 0, 0, 0, 0];
  var dailyShipping = [0, 0, 0, 0, 0, 0, 0];
  var dailyReturnFees = [0, 0, 0, 0, 0, 0, 0];
  var dailyCasa = [0, 0, 0, 0, 0, 0, 0];
  var dailyMajor = [0, 0, 0, 0, 0, 0, 0];
  var dailyRemote = [0, 0, 0, 0, 0, 0, 0];
  var dailyDates = [];
  var now = new Date();

  for (var d = 0; d < 7; d++) {
    var dt = new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
    dailyDates.push(Utilities.formatDate(dt, tz, "dd/MM/yyyy"));
  }

  for (var p = 0; p < PRODUCT_SHEETS.length; p++) {
    var shName = PRODUCT_SHEETS[p];
    productStats[shName] = {
      total: 0,
      confirmed: 0,
      delivered: 0,
      waiting: 0,
      cancelled: 0,
      revenueDelivered: 0
    };
    var sh = ss.getSheetByName(shName);
    if (!sh) continue;

    var lastRow = sh.getLastRow();
    if (lastRow <= 1) continue;

    var numRows = lastRow - 1;
    var data = sh.getRange(2, 1, numRows, 14).getValues();

    for (var r = 0; r < data.length; r++) {
      var row = data[r];
      var orderId = "" + (row[1] || "");
      if (!orderId) continue;

      totalOrders++;
      productStats[shName].total++;

      var orderDateKey = formatDateAsDayKey(row[0], tz);
      var cityVal = "" + (row[4] || "");
      var qtyVal = row[8];
      var amount = parseAmount(row[10]);

      // Décomposition en pièces unitaires (Packs Trio & Pack 4 Produits inclus)
      var pieceInfo = getOrderUnitPieces(shName, qtyVal, amount);
      var orderCogs = 0;
      for (var uName in pieceInfo.units) {
        if (pieceInfo.units.hasOwnProperty(uName)) {
          orderCogs += pieceInfo.units[uName] * (params.unitCost[uName] || 0);
        }
      }

      // Frais livraison selon ville
      var shipInfo = getShippingInfo(cityVal, params);

      // Statut commande (Colonne L, index 11)
      var ordSt = ("" + (row[11] || "")).trim();
      if (!ordSt) ordSt = "Nouveau";
      if (orderStatusCounts[ordSt] !== undefined) {
        orderStatusCounts[ordSt]++;
      }
      if (ordSt === "Confirmé") {
        productStats[shName].confirmed++;
        totalConfirmedRevenue += amount;
      }
      if (ordSt === "Annulé") productStats[shName].cancelled++;

      // Statut livraison (Colonne M, index 12)
      var delSt = ("" + (row[12] || "")).trim();
      if (!delSt) delSt = "En attente";
      if (deliveryStatusCounts[delSt] !== undefined) {
        deliveryStatusCounts[delSt]++;
      }

      if (delSt === "Livré") {
        productStats[shName].delivered++;
        productStats[shName].revenueDelivered += amount;
        totalDeliveredRevenue += amount;
        globalCogs += orderCogs;
        globalShippingPack += shipInfo.fee + params.packagingFee;
        if (shipInfo.shortLabel === "Casa") globalShipCasa++;
        else if (shipInfo.shortLabel === "Loin") globalShipRemote++;
        else globalShipMajor++;

        for (var uDel in pieceInfo.units) {
          if (pieceInfo.units.hasOwnProperty(uDel) && stockStats[uDel]) {
            if (pieceInfo.isPack) stockStats[uDel].deliveredPack += pieceInfo.units[uDel];
            else stockStats[uDel].deliveredUnit += pieceInfo.units[uDel];
          }
        }
      } else if (delSt === "En préparation" || delSt === "Expédié") {
        totalInProgressRevenue += amount;
        for (var uPr in pieceInfo.units) {
          if (pieceInfo.units.hasOwnProperty(uPr) && stockStats[uPr]) {
            stockStats[uPr].inProgress += pieceInfo.units[uPr];
          }
        }
      } else if (delSt === "Retour") {
        globalReturnFees += params.returnFee;
        for (var uRet in pieceInfo.units) {
          if (pieceInfo.units.hasOwnProperty(uRet) && stockStats[uRet]) {
            stockStats[uRet].returned += pieceInfo.units[uRet];
          }
        }
      } else if (delSt === "En attente") {
        productStats[shName].waiting++;
      }

      // Suivi quotidien (7 derniers jours)
      if (orderDateKey) {
        for (var dayIdx = 0; dayIdx < 7; dayIdx++) {
          if (orderDateKey === dailyDates[dayIdx]) {
            dailyCounts[dayIdx]++;
            if (ordSt === "Confirmé") dailyConfirmed[dayIdx]++;
            if (delSt === "Livré") {
              dailyDelivered[dayIdx]++;
              dailyRevenue[dayIdx] += amount;
              dailyCogs[dayIdx] += orderCogs;
              dailyShipping[dayIdx] += shipInfo.fee + params.packagingFee;
              weeklyDeliveredRevenue += amount;
              if (shipInfo.shortLabel === "Casa") dailyCasa[dayIdx]++;
              else if (shipInfo.shortLabel === "Loin") dailyRemote[dayIdx]++;
              else dailyMajor[dayIdx]++;
            } else if (delSt === "Retour") {
              dailyReturns[dayIdx]++;
              dailyReturnFees[dayIdx] += params.returnFee;
            }
            break;
          }
        }
      }
    }
  }

  // Calculs taux
  var confirmedTotal = orderStatusCounts["Confirmé"];
  var deliveredTotal = deliveryStatusCounts["Livré"];
  var inProgressTotal = deliveryStatusCounts["En préparation"] + deliveryStatusCounts["Expédié"];
  var cancelledTotal = orderStatusCounts["Annulé"] + orderStatusCounts["Injoignable"];
  var returnTotal = deliveryStatusCounts["Retour"];
  var deliveryRate = confirmedTotal > 0
    ? ((deliveredTotal / confirmedTotal) * 100).toFixed(1) + "%"
    : totalOrders > 0
    ? ((deliveredTotal / totalOrders) * 100).toFixed(1) + "%"
    : "0.0%";

  // 1. Écriture des 7 blocs KPI de volume (Lignes 5 à 7)
  dash.getRange("A6").setValue(totalOrders);
  dash.getRange("C6").setValue(confirmedTotal);
  dash.getRange("E6").setValue(deliveredTotal);
  dash.getRange("G6").setValue(inProgressTotal);
  dash.getRange("I6").setValue(cancelledTotal);
  dash.getRange("K6").setValue(returnTotal);
  dash.getRange("M6").setValue(deliveryRate);

  // 2. Écriture des 4 blocs financiers en MAD (Lignes 8 à 10)
  dash.getRange("A9").setValue(formatMAD(totalDeliveredRevenue));
  dash.getRange("D9").setValue(formatMAD(totalInProgressRevenue));
  dash.getRange("G9").setValue(formatMAD(totalConfirmedRevenue));
  dash.getRange("J9").setValue(formatMAD(weeklyDeliveredRevenue));

  // 3. Écriture du Tableau 1 : Statuts de commande (Ligne 14 à 17)
  var orderStatusKeys = ["Nouveau", "Confirmé", "Injoignable", "Annulé"];
  for (var os = 0; os < orderStatusKeys.length; os++) {
    var rowIdx = 14 + os;
    var count = orderStatusCounts[orderStatusKeys[os]] || 0;
    var pct = totalOrders > 0 ? ((count / totalOrders) * 100).toFixed(1) + "%" : "0%";
    dash.getRange("B" + rowIdx).setValue(count);
    dash.getRange("C" + rowIdx).setValue(pct);
  }

  // 4. Écriture du Tableau 2 : Statuts de livraison (Ligne 14 à 18)
  var deliveryStatusKeys = ["En attente", "En préparation", "Expédié", "Livré", "Retour"];
  for (var ds = 0; ds < deliveryStatusKeys.length; ds++) {
    var rowDelIdx = 14 + ds;
    var delCount = deliveryStatusCounts[deliveryStatusKeys[ds]] || 0;
    var delPct = totalOrders > 0 ? ((delCount / totalOrders) * 100).toFixed(1) + "%" : "0%";
    dash.getRange("H" + rowDelIdx).setValue(delCount);
    dash.getRange("I" + rowDelIdx).setValue(delPct);
  }

  // 5. Écriture du Tableau 3 : Performance & CA par produit
  var sumTot = 0, sumConf = 0, sumLiv = 0, sumAtt = 0, sumAnn = 0, sumRev = 0;
  for (var pIdx = 0; pIdx < PRODUCT_SHEETS.length; pIdx++) {
    var pRow = 22 + pIdx;
    var pName = PRODUCT_SHEETS[pIdx];
    var stat = productStats[pName];
    sumTot += stat.total;
    sumConf += stat.confirmed;
    sumLiv += stat.delivered;
    sumAtt += stat.waiting;
    sumAnn += stat.cancelled;
    sumRev += stat.revenueDelivered;

    var pRate = stat.confirmed > 0
      ? ((stat.delivered / stat.confirmed) * 100).toFixed(1) + "%"
      : stat.total > 0
      ? ((stat.delivered / stat.total) * 100).toFixed(1) + "%"
      : "0.0%";

    dash.getRange("B" + pRow).setValue(stat.total);
    dash.getRange("C" + pRow).setValue(stat.confirmed);
    dash.getRange("D" + pRow).setValue(stat.delivered);
    dash.getRange("E" + pRow).setValue(stat.waiting);
    dash.getRange("F" + pRow).setValue(stat.cancelled);
    dash.getRange("G" + pRow).setValue(pRate);
    dash.getRange("H" + pRow).setValue(formatMAD(stat.revenueDelivered));
  }

  var totalPRow = 22 + PRODUCT_SHEETS.length;
  var globalRate = sumConf > 0
    ? ((sumLiv / sumConf) * 100).toFixed(1) + "%"
    : sumTot > 0
    ? ((sumLiv / sumTot) * 100).toFixed(1) + "%"
    : "0.0%";

  dash.getRange("B" + totalPRow).setValue(sumTot);
  dash.getRange("C" + totalPRow).setValue(sumConf);
  dash.getRange("D" + totalPRow).setValue(sumLiv);
  dash.getRange("E" + totalPRow).setValue(sumAtt);
  dash.getRange("F" + totalPRow).setValue(sumAnn);
  dash.getRange("G" + totalPRow).setValue(globalRate);
  dash.getRange("H" + totalPRow).setValue(formatMAD(sumRev));

  // 6. Écriture du Tableau 4 : Suivi quotidien, dépenses & bénéfice net (7 derniers jours)
  var qHeadRow = totalPRow + 3;
  var sumWeekCreated = 0, sumWeekConf = 0, sumWeekLiv = 0, sumWeekRet = 0;
  var sumWeekRev = 0, sumWeekCogs = 0, sumWeekShip = 0, sumWeekAds = 0, sumWeekNet = 0;

  for (var dIdx = 0; dIdx < 7; dIdx++) {
    var dRow = qHeadRow + 1 + dIdx;
    var dayItem = daysBack[dIdx];
    var dateLabel = dailyDates[dIdx];
    var dayAds = ads.byDate[dateLabel] || 0;
    var dayShipTotal = dailyShipping[dIdx] + dailyReturnFees[dIdx];
    var dayNet = dailyRevenue[dIdx] - dailyCogs[dIdx] - dayShipTotal - dayAds;
    var dayMargin = dailyRevenue[dIdx] > 0 ? ((dayNet / dailyRevenue[dIdx]) * 100).toFixed(0) + "%" : "-";

    sumWeekCreated += dailyCounts[dIdx];
    sumWeekConf += dailyConfirmed[dIdx];
    sumWeekLiv += dailyDelivered[dIdx];
    sumWeekRet += dailyReturns[dIdx];
    sumWeekRev += dailyRevenue[dIdx];
    sumWeekCogs += dailyCogs[dIdx];
    sumWeekShip += dayShipTotal;
    sumWeekAds += dayAds;
    sumWeekNet += dayNet;

    dash.getRange("A" + dRow).setValue(dayItem.label + " (" + dateLabel + ")")
      .setFontWeight(dIdx === 0 ? "bold" : "normal");
    dash.getRange("B" + dRow).setValue(dailyCounts[dIdx]);
    dash.getRange("C" + dRow).setValue(dailyConfirmed[dIdx]);
    dash.getRange("D" + dRow).setValue(dailyDelivered[dIdx]);
    dash.getRange("E" + dRow).setValue(dailyReturns[dIdx]);
    dash.getRange("F" + dRow).setValue(formatMAD(dailyRevenue[dIdx]));
    dash.getRange("G" + dRow).setValue(formatMAD(dailyCogs[dIdx]));
    dash.getRange("H" + dRow).setValue(formatMAD(dayShipTotal));
    dash.getRange("I" + dRow).setValue(formatMAD(dayAds));

    dash.getRange("J" + dRow).setValue(formatMAD(dayNet));
    var netRange = dash.getRange("J" + dRow + ":K" + dRow);
    if (dayNet < 0) {
      netRange.setBackground("#FFEBEE").setFontColor("#C62828");
    } else if (dayNet > 0) {
      netRange.setBackground("#E8F5E9").setFontColor("#1B5E20");
    } else {
      netRange.setBackground("#F3F4F6").setFontColor("#374151");
    }

    var obsParts = [];
    if (dailyDelivered[dIdx] > 0) {
      obsParts.push("Marge " + dayMargin);
      obsParts.push("Casa:" + dailyCasa[dIdx] + " GV:" + dailyMajor[dIdx] + " Loin:" + dailyRemote[dIdx]);
    } else if (dayAds > 0) {
      obsParts.push("Ads saisis, 0 livré");
    } else if (dIdx === 0) {
      obsParts.push("⚡ Commandes du jour");
    }
    dash.getRange("L" + dRow).setValue(obsParts.length > 0 ? obsParts.join(" • ") : "-");
  }

  // Ligne Total Semaine
  var weekRow = qHeadRow + 1 + 7;
  var weekMargin = sumWeekRev > 0 ? ((sumWeekNet / sumWeekRev) * 100).toFixed(1) + "%" : "0.0%";
  dash.getRange("A" + weekRow).setValue("TOTAL SEMAINE (7J)");
  dash.getRange("B" + weekRow).setValue(sumWeekCreated);
  dash.getRange("C" + weekRow).setValue(sumWeekConf);
  dash.getRange("D" + weekRow).setValue(sumWeekLiv);
  dash.getRange("E" + weekRow).setValue(sumWeekRet);
  dash.getRange("F" + weekRow).setValue(formatMAD(sumWeekRev));
  dash.getRange("G" + weekRow).setValue(formatMAD(sumWeekCogs));
  dash.getRange("H" + weekRow).setValue(formatMAD(sumWeekShip));
  dash.getRange("I" + weekRow).setValue(formatMAD(sumWeekAds));
  dash.getRange("J" + weekRow).setValue(formatMAD(sumWeekNet));
  var wNetRange = dash.getRange("J" + weekRow + ":K" + weekRow);
  if (sumWeekNet < 0) wNetRange.setBackground("#FFCDD2").setFontColor("#B71C1C");
  else wNetRange.setBackground("#C8E6C9").setFontColor("#1B5E20");
  dash.getRange("L" + weekRow).setValue("Marge nette 7J : " + weekMargin);

  // 7. Écriture du Tableau 5 : Stock & Retours
  var stockHeadRow = weekRow + 3;
  var totInit = 0, totUnitOut = 0, totPackOut = 0, totOut = 0, totInProg = 0, totRet = 0, totAvail = 0, totVal = 0;

  for (var uIdx = 0; uIdx < UNIT_PRODUCT_SHEETS.length; uIdx++) {
    var sRow = stockHeadRow + 1 + uIdx;
    var uName = UNIT_PRODUCT_SHEETS[uIdx];
    var st = stockStats[uName];
    var initQty = params.initialStock[uName] || 0;
    var thresh = params.stockThreshold[uName] || 0;
    var unitCostVal = params.unitCost[uName] || 0;

    var outTotal = st.deliveredUnit + st.deliveredPack;
    var available = initQty - outTotal; // Les retours ne sont pas déduits -> réintégrés automatiquement
    var stockValue = available > 0 ? available * unitCostVal : 0;
    var retRate = (outTotal + st.returned) > 0
      ? ((st.returned / (outTotal + st.returned)) * 100).toFixed(1) + "%"
      : "0.0%";

    totInit += initQty;
    totUnitOut += st.deliveredUnit;
    totPackOut += st.deliveredPack;
    totOut += outTotal;
    totInProg += st.inProgress;
    totRet += st.returned;
    totAvail += available;
    totVal += stockValue;

    dash.getRange("B" + sRow).setValue(initQty);
    dash.getRange("C" + sRow).setValue(st.deliveredUnit);
    dash.getRange("D" + sRow).setValue(st.deliveredPack);
    dash.getRange("E" + sRow).setValue(outTotal);
    dash.getRange("F" + sRow).setValue(st.inProgress);
    dash.getRange("G" + sRow).setValue(st.returned);

    var availCell = dash.getRange("H" + sRow);
    availCell.setValue(available);
    var statusCell = dash.getRange("K" + sRow);
    var statusRange = dash.getRange("K" + sRow + ":N" + sRow);
    if (initQty === 0) {
      availCell.setBackground("#F3F4F6").setFontColor("#4B5563");
      statusCell.setValue("⚙️ À configurer (Paramètres & Stock)");
      statusRange.setBackground("#EEF2FF").setFontColor("#1E3A8A");
    } else if (available <= 0) {
      availCell.setBackground("#FFEBEE").setFontColor("#C62828");
      statusCell.setValue("🔴 Rupture de stock");
      statusRange.setBackground("#FFEBEE").setFontColor("#C62828");
    } else if (available <= thresh) {
      availCell.setBackground("#FFF8E1").setFontColor("#E65100");
      statusCell.setValue("⚠️ Stock faible — réassort");
      statusRange.setBackground("#FFF8E1").setFontColor("#E65100");
    } else {
      availCell.setBackground("#E8F5E9").setFontColor("#1B5E20");
      statusCell.setValue("✅ Stock OK");
      statusRange.setBackground("#E8F5E9").setFontColor("#1B5E20");
    }

    dash.getRange("I" + sRow).setValue(formatMAD(stockValue));
    dash.getRange("J" + sRow).setValue(retRate);
  }

  var stockTotalRow = stockHeadRow + 1 + UNIT_PRODUCT_SHEETS.length;
  var globalRetRate = (totOut + totRet) > 0 ? ((totRet / (totOut + totRet)) * 100).toFixed(1) + "%" : "0.0%";
  dash.getRange("B" + stockTotalRow).setValue(totInit);
  dash.getRange("C" + stockTotalRow).setValue(totUnitOut);
  dash.getRange("D" + stockTotalRow).setValue(totPackOut);
  dash.getRange("E" + stockTotalRow).setValue(totOut);
  dash.getRange("F" + stockTotalRow).setValue(totInProg);
  dash.getRange("G" + stockTotalRow).setValue(totRet);
  dash.getRange("H" + stockTotalRow).setValue(totAvail);
  dash.getRange("I" + stockTotalRow).setValue(formatMAD(totVal));
  dash.getRange("J" + stockTotalRow).setValue(globalRetRate);

  // 8. Écriture du Tableau 6 : Bilan Rentabilité Global
  var bilanHeadRow = stockTotalRow + 3;
  var globalNet = totalDeliveredRevenue - globalCogs - globalShippingPack - globalReturnFees - ads.total;
  var globalMargin = totalDeliveredRevenue > 0 ? ((globalNet / totalDeliveredRevenue) * 100).toFixed(1) + "%" : "0.0%";

  dash.getRange("D" + (bilanHeadRow + 1)).setValue(formatMAD(totalDeliveredRevenue));
  dash.getRange("F" + (bilanHeadRow + 1)).setValue(deliveredTotal + " commande(s) livrée(s)");

  dash.getRange("D" + (bilanHeadRow + 2)).setValue(formatMAD(globalCogs));
  dash.getRange("F" + (bilanHeadRow + 2)).setValue("Coûts unitaires & Packs depuis « Paramètres & Stock »");

  dash.getRange("D" + (bilanHeadRow + 3)).setValue(formatMAD(globalShippingPack));
  dash.getRange("F" + (bilanHeadRow + 3)).setValue("Casa: " + globalShipCasa + " (" + params.shippingCasa + " DH) • GV: " + globalShipMajor + " (" + params.shippingMajor + " DH) • Loin: " + globalShipRemote + " (" + params.shippingRemote + " DH)");

  dash.getRange("D" + (bilanHeadRow + 4)).setValue(formatMAD(globalReturnFees));
  dash.getRange("F" + (bilanHeadRow + 4)).setValue(returnTotal + " retour(s) × " + params.returnFee + " MAD");

  dash.getRange("D" + (bilanHeadRow + 5)).setValue(formatMAD(ads.total));
  dash.getRange("F" + (bilanHeadRow + 5)).setValue("Total saisi dans l'onglet « Dépenses Ads »");

  var gNetCell = dash.getRange("D" + (bilanHeadRow + 6));
  gNetCell.setValue(formatMAD(globalNet));
  if (globalNet < 0) {
    dash.getRange("A" + (bilanHeadRow + 6) + ":I" + (bilanHeadRow + 6)).setBackground("#FFCDD2").setFontColor("#B71C1C");
  } else {
    dash.getRange("A" + (bilanHeadRow + 6) + ":I" + (bilanHeadRow + 6)).setBackground("#C8E6C9").setFontColor("#1B5E20");
  }
  dash.getRange("F" + (bilanHeadRow + 6)).setValue("Marge nette globale : " + globalMargin);
}

/**
 * Normalise n'importe quelle valeur de cellule Date en chaîne "JJ/MM/AAAA".
 * Gère nativement :
 *   - Les objets Date JavaScript renvoyés par getValues()
 *   - Les chaînes de caractères formatées ("23/09/2026 10:18", "23/09/2026", "2026-09-23")
 *   - Les numéros de série de date Google Sheets
 */
function formatDateAsDayKey(rawVal, tz) {
  if (!rawVal) return "";
  if (!tz) tz = "GMT+1";

  // 1. Objet Date JavaScript natif (renvoyé par sheet.getValues() pour toute cellule Date)
  if (rawVal instanceof Date || Object.prototype.toString.call(rawVal) === "[object Date]") {
    try {
      return Utilities.formatDate(rawVal, tz, "dd/MM/yyyy");
    } catch (e) {
      var d = rawVal.getDate();
      var m = rawVal.getMonth() + 1;
      var y = rawVal.getFullYear();
      return (d < 10 ? "0" + d : "" + d) + "/" + (m < 10 ? "0" + m : "" + m) + "/" + y;
    }
  }

  // 2. Numéro de série de date Excel/Sheets
  if (typeof rawVal === "number" && rawVal > 30000 && rawVal < 60000) {
    try {
      var dObj = new Date(Math.round((rawVal - 25569) * 86400 * 1000));
      return Utilities.formatDate(dObj, tz, "dd/MM/yyyy");
    } catch (e) {}
  }

  var str = ("" + rawVal).trim();
  if (!str) return "";

  // 3. Format JJ/MM/AAAA ou JJ-MM-AAAA (ex: "23/09/2026 10:18" ou "23/09/2026")
  var dmy = str.match(/(\\d{1,2})[\\/\\.-](\\d{1,2})[\\/\\.-](\\d{4})/);
  if (dmy) {
    var day = parseInt(dmy[1], 10);
    var month = parseInt(dmy[2], 10);
    var year = dmy[3];
    return (day < 10 ? "0" + day : "" + day) + "/" + (month < 10 ? "0" + month : "" + month) + "/" + year;
  }

  // 4. Format ISO AAAA-MM-JJ (ex: "2026-09-23")
  var ymd = str.match(/(\\d{4})[\\/\\.-](\\d{1,2})[\\/\\.-](\\d{1,2})/);
  if (ymd) {
    var y = ymd[1];
    var m2 = parseInt(ymd[2], 10);
    var d2 = parseInt(ymd[3], 10);
    return (d2 < 10 ? "0" + d2 : "" + d2) + "/" + (m2 < 10 ? "0" + m2 : "" + m2) + "/" + y;
  }

  // 5. Tenter un parsing Date si c'est une chaîne arbitraire
  var parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    try {
      return Utilities.formatDate(parsed, tz, "dd/MM/yyyy");
    } catch (e) {}
  }

  return "";
}

function parseAmount(val) {
  if (val == null) return 0;
  if (typeof val === "number") return val;
  var str = ("" + val).replace(/[^0-9.,]/g, "").replace(",", ".");
  var n = parseFloat(str);
  return isNaN(n) ? 0 : n;
}

function formatMAD(amount) {
  return Math.round(amount).toString().replace(/\\B(?=(\\d{3})+(?!\\d))/g, " ") + " MAD";
}

/**
 * Trigger automatique quand l'utilisateur change un statut dans une feuille
 */
function onEdit(e) {
  if (!e || !e.range) return;
  try {
    var sheet = e.range.getSheet();
    var sheetName = sheet.getName();

    // Recalcul instantané si modification dans Paramètres & Stock ou Dépenses Ads
    if (sheetName === PARAMS_SHEET_NAME || sheetName === ADS_SHEET_NAME) {
      updateDashboardLive(sheet.getParent());
      return;
    }

    if (PRODUCT_SHEETS.indexOf(sheetName) !== -1) {
      var col = e.range.getColumn();
      // Si Date (1), Ville (5), Quantité (9), Prix (11), Statut commande (12) ou Statut livraison (13) est modifié
      if (col === 1 || col === 5 || col === 9 || col === 11 || col === 12 || col === 13) {
        var row = e.range.getRow();
        if (row >= 2) {
          var val = ("" + e.range.getValue()).trim();
          if (col === 12) {
            if (val === "Confirmé") {
              e.range.setBackground("#E8F5E9").setFontColor("#2E7D32");
            } else if (val === "Nouveau") {
              e.range.setBackground("#E3F2FD").setFontColor("#1565C0");
            } else if (val === "Injoignable") {
              e.range.setBackground("#FFF3E0").setFontColor("#E65100");
            } else if (val === "Annulé") {
              e.range.setBackground("#FFEBEE").setFontColor("#C62828");
            }
          } else if (col === 13) {
            if (val === "Livré") {
              e.range.setBackground("#E8F5E9").setFontColor("#2E7D32");
            } else if (val === "Expédié") {
              e.range.setBackground("#E3F2FD").setFontColor("#1565C0");
            } else if (val === "En préparation") {
              e.range.setBackground("#FFFDE7").setFontColor("#F9A825");
            } else if (val === "En attente") {
              e.range.setBackground("#FFF8E1").setFontColor("#F57F17");
            } else if (val === "Retour") {
              e.range.setBackground("#FCE4EC").setFontColor("#AD1457");
            }
          }
        }
        // Mise à jour instantanée du Tableau de bord, bénéfices & stock en direct
        updateDashboardLive(sheet.getParent());
      }
    }
  } catch (err) {
    // Silencieux
  }
}

function styleSectionTitle(range) {
  range.setBackground("#8B3045");
  range.setFontColor("#FFFFFF");
  range.setFontFamily("Arial");
  range.setFontSize(11);
  range.setFontWeight("bold");
  range.setVerticalAlignment("middle");
}

function styleTableHeader(range) {
  range.setBackground("#F3EBEF");
  range.setFontColor("#4A1521");
  range.setFontFamily("Arial");
  range.setFontSize(9.5);
  range.setFontWeight("bold");
  range.setHorizontalAlignment("center");
  range.setVerticalAlignment("middle");
}

/**
 * Menu personnalisé 🌸 Oryven dans Google Sheets pour actualiser en 1 clic
 */
function onOpen() {
  var ui = SpreadsheetApp.getUi();
  ui.createMenu("🌸 Oryven")
    .addItem("📊 Actualiser le Tableau de bord, Bénéfices & Stock", "menuRebuildDashboard")
    .addItem("🚚 Synchroniser la feuille Export Livraison", "menuSyncDelivery")
    .addItem("📧 Tester l'envoi d'email de notification", "testerEnvoiEmailNotification")
    .addItem("🧪 Envoyer les 7 commandes tests pour initialiser", "testerCreationFeuilles")
    .addToUi();
}

function menuRebuildDashboard() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureAllSheetsAndDashboard(ss);
  var dash = ss.getSheetByName("Tableau de bord");
  if (dash) {
    buildDashboardSheet(dash);
  }
  updateDashboardLive(ss);
  SpreadsheetApp.getUi().alert("✅ Tableau de bord (Bénéfice Net, Ads, Livraison 18/35/45 DH), Stock & Retours actualisés ! Vos commandes, paramètres et dépenses Ads sont conservés.");
}

function menuSyncDelivery() {
  var count = syncAllOrdersToDeliveryExport();
  SpreadsheetApp.getUi().alert("✅ Synchronisation réussie : " + count + " commande(s) ajoutée(s) dans la feuille 'Export Livraison' !");
}

/**
 * Détermination automatique du nom de la feuille selon le produit commandé
 */
function determineSheetName(order) {
  if (order.sheetName && order.sheetName.trim()) {
    return order.sheetName.trim();
  }
  var str = ((order.productDetails || "") + " " + (order.productName || "") + " " + (order.productId || "")).toLowerCase();
  if (str.indexOf("trio") !== -1 || str.indexOf("pack-tote-bandeaux") !== -1 || str.indexOf("tote-bandeaux") !== -1 || str.indexOf("tote bag + 2 bandeaux") !== -1 || str.indexOf("1 sac + 2 bandeaux") !== -1) return "Pack Trio";
  if (str.indexOf("pack") !== -1 || str.indexOf("4 produits") !== -1) return "Pack 4 Produits";
  if (str.indexOf("headband") !== -1 || str.indexOf("bandeau") !== -1) return "Bandeau";
  if (str.indexOf("visor") !== -1 || str.indexOf("visiere") !== -1 || str.indexOf("visière") !== -1) return "Visière";
  if (str.indexOf("tote") !== -1 || str.indexOf("sac") !== -1) return "Tote Bag";
  if (str.indexOf("sock") !== -1 || str.indexOf("chaussette") !== -1) return "Chaussettes";
  if (str.indexOf("hoodie") !== -1 || str.indexOf("sweat") !== -1 || str.indexOf("oversize") !== -1) return "Hoodie";
  return "Pack 4 Produits";
}

function extractProductName(order) {
  if (order.productName) return order.productName;
  if (!order.productDetails) return "Produit Oryven";
  var bracketIdx = order.productDetails.indexOf("[");
  if (bracketIdx !== -1) return order.productDetails.substring(0, bracketIdx).trim();
  var dashIdx = order.productDetails.indexOf("-");
  if (dashIdx !== -1) return order.productDetails.substring(0, dashIdx).trim();
  return order.productDetails;
}

function extractOfferTitle(order) {
  if (order.offerTitle) return order.offerTitle;
  if (!order.productDetails) return "Solo";
  var m = order.productDetails.match(/\\[(.*?)\\]/);
  if (m && m[1]) return m[1].replace(/Offre:\\s*/i, "").trim();
  return "Solo";
}

function extractQuantity(order) {
  if (order.quantity) return order.quantity;
  if (!order.productDetails) return 1;
  var m = order.productDetails.match(/\\(Qté:\\s*(\\d+)\\)/i);
  if (m && m[1]) return parseInt(m[1], 10);
  if (order.productDetails.toLowerCase().indexOf("duo") !== -1) return 2;
  if (order.productDetails.toLowerCase().indexOf("trio") !== -1) return 3;
  if (order.productDetails.toLowerCase().indexOf("4 produits") !== -1 || order.productDetails.toLowerCase().indexOf("pack complet") !== -1) return 4;
  return 1;
}

function extractVariants(order) {
  if (order.variants) return order.variants;
  if (!order.productDetails) return "-";
  var varIdx = order.productDetails.indexOf("Variantes :");
  if (varIdx !== -1) return order.productDetails.substring(varIdx + 11).trim();
  var colIdx = order.productDetails.indexOf("Couleur :");
  if (colIdx !== -1) return order.productDetails.substring(colIdx + 9).trim();
  return "-";
}

function formatMoroccanPhone(phone) {
  if (!phone) return "";
  var clean = ("" + phone).replace(/[^0-9]/g, "");
  if (clean.indexOf("0") === 0) clean = "212" + clean.substring(1);
  else if (clean.indexOf("212") !== 0) clean = "212" + clean;
  return clean;
}

/**
 * Envoie une notification automatique par e-mail à l'administrateur
 * avec tous les détails de la commande reçue
 */
function sendOrderEmailNotification(order, recipientEmail) {
  if (!recipientEmail) return;

  var orderId = order.orderId || ("ORY-" + Math.floor(Math.random() * 90000 + 10000));
  var dateStr = order.date || Utilities.formatDate(new Date(), "GMT+1", "dd/MM/yyyy HH:mm");
  var clientName = order.fullName || "Client";
  var rawPhone = order.phone || "";
  var cleanPhone = formatMoroccanPhone(rawPhone);
  var city = order.city || "Non spécifiée";
  var address = order.address || "Non spécifiée";
  var prodName = order.productName || extractProductName(order);
  var offer = order.offerTitle || extractOfferTitle(order);
  var qty = order.quantity || extractQuantity(order);
  var variants = order.variants || extractVariants(order);
  var amount = order.totalAmount != null ? order.totalAmount + " MAD" : "Paiement à la livraison";

  var waMessage = "Bonjour " + clientName + ", nous avons bien reçu votre commande Oryven #" + orderId + " : " + prodName + " (" + offer + ") pour un montant de " + amount + ". Merci de nous confirmer votre disponibilité de livraison à " + city + " svp.";
  var waLink = "https://api.whatsapp.com/send?phone=" + cleanPhone + "&text=" + encodeURIComponent(waMessage);

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetUrl = ss ? ss.getUrl() : "";

  var subject = "🌸 Nouvelle Commande Oryven #" + orderId + " - " + clientName + " (" + amount + ")";

  var htmlBody = "" +
    "<!DOCTYPE html>" +
    "<html>" +
    "<head><meta charset='utf-8'></head>" +
    "<body style='margin:0;padding:0;background-color:#f4f5f7;font-family:Arial,Helvetica,sans-serif;color:#333333;line-height:1.5;'>" +
    "  <table role='presentation' width='100%' cellpadding='0' cellspacing='0' style='background-color:#f4f5f7;padding:25px 10px;'>" +
    "    <tr>" +
    "      <td align='center'>" +
    "        <table role='presentation' width='100%' style='max-width:600px;background-color:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 4px 15px rgba(0,0,0,0.08);border:1px solid #e5e7eb;'>" +
    "          <!-- HEADER -->" +
    "          <tr>" +
    "            <td style='background:linear-gradient(135deg, #7A283B 0%, #521623 100%);padding:28px 24px;text-align:center;color:#ffffff;'>" +
    "              <div style='font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#F9CBD3;margin-bottom:6px;'>Oryven Maroc — Notification Directe</div>" +
    "              <h1 style='margin:0;font-size:22px;font-weight:800;letter-spacing:0.5px;'>🎉 NOUVELLE COMMANDE REÇUE !</h1>" +
    "              <div style='display:inline-block;margin-top:12px;background:rgba(255,255,255,0.18);border:1px solid rgba(255,255,255,0.3);padding:6px 16px;border-radius:20px;font-size:13px;font-weight:700;'>" +
    "                N° " + orderId + " • " + amount + "" +
    "              </div>" +
    "            </td>" +
    "          </tr>" +
    "          <!-- BODY -->" +
    "          <tr>" +
    "            <td style='padding:24px;'>" +
    "              <!-- INFO BANNER -->" +
    "              <table width='100%' cellpadding='0' cellspacing='0' style='background:#fdf6f7;border-left:4px solid #7A283B;border-radius:6px;padding:12px 14px;margin-bottom:20px;'>" +
    "                <tr>" +
    "                  <td>" +
    "                    <div style='font-size:12px;color:#7A283B;font-weight:700;'>Date de réception :</div>" +
    "                    <div style='font-size:14px;color:#1f2937;font-weight:600;'>" + dateStr + "</div>" +
    "                  </td>" +
    "                  <td align='right'>" +
    "                    <span style='background:#e0f2fe;color:#0369a1;padding:4px 10px;border-radius:12px;font-size:11px;font-weight:700;'>Paiement à la livraison</span>" +
    "                  </td>" +
    "                </tr>" +
    "              </table>" +
    "              <!-- CLIENT DETAILS -->" +
    "              <h3 style='margin:0 0 10px 0;font-size:13px;text-transform:uppercase;letter-spacing:1px;color:#7A283B;border-bottom:2px solid #f3e8ea;padding-bottom:6px;'>👤 Coordonnées du Client</h3>" +
    "              <table width='100%' cellpadding='6' cellspacing='0' style='font-size:13px;margin-bottom:20px;'>" +
    "                <tr><td width='32%' style='color:#6b7280;font-weight:600;'>Nom complet :</td><td style='color:#111827;font-weight:700;'>" + clientName + "</td></tr>" +
    "                <tr><td style='color:#6b7280;font-weight:600;'>Téléphone :</td><td><a href='tel:" + rawPhone + "' style='color:#7A283B;font-weight:700;text-decoration:none;'>" + rawPhone + "</a></td></tr>" +
    "                <tr><td style='color:#6b7280;font-weight:600;'>Ville :</td><td style='color:#111827;font-weight:700;'>" + city + "</td></tr>" +
    "                <tr><td style='color:#6b7280;font-weight:600;'>Adresse complète :</td><td style='color:#111827;font-weight:600;'>" + address + "</td></tr>" +
    "              </table>" +
    "              <!-- PRODUCT DETAILS -->" +
    "              <h3 style='margin:0 0 10px 0;font-size:13px;text-transform:uppercase;letter-spacing:1px;color:#7A283B;border-bottom:2px solid #f3e8ea;padding-bottom:6px;'>🛍️ Détails de la Commande</h3>" +
    "              <table width='100%' cellpadding='6' cellspacing='0' style='font-size:13px;margin-bottom:22px;background:#fafafa;border:1px solid #f0f0f0;border-radius:8px;'>" +
    "                <tr><td width='32%' style='color:#6b7280;font-weight:600;'>Produit :</td><td style='color:#111827;font-weight:700;'>" + prodName + "</td></tr>" +
    "                <tr><td style='color:#6b7280;font-weight:600;'>Formule / Offre :</td><td style='color:#111827;font-weight:600;'>" + offer + "</td></tr>" +
    "                <tr><td style='color:#6b7280;font-weight:600;'>Quantité :</td><td style='color:#111827;font-weight:700;'>" + qty + "</td></tr>" +
    (variants ? "<tr><td style='color:#6b7280;font-weight:600;'>Variante(s) :</td><td style='color:#7A283B;font-weight:700;'>" + variants + "</td></tr>" : "") +
    "                <tr style='border-top:1px solid #e5e7eb;'><td style='color:#111827;font-weight:700;font-size:14px;padding-top:10px;'>Total à payer :</td><td style='color:#7A283B;font-weight:800;font-size:16px;padding-top:10px;'>" + amount + "</td></tr>" +
    "              </table>" +
    "              <!-- QUICK ACTIONS -->" +
    "              <table width='100%' cellpadding='0' cellspacing='0' style='margin-bottom:15px;'>" +
    "                <tr>" +
    "                  <td align='center' style='padding-right:6px;'>" +
    "                    <a href='" + waLink + "' target='_blank' style='display:block;background-color:#25D366;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:12px 16px;border-radius:8px;text-align:center;'>💬 Confirmer sur WhatsApp</a>" +
    "                  </td>" +
    "                  <td align='center' style='padding-left:6px;'>" +
    "                    <a href='tel:" + rawPhone + "' style='display:block;background-color:#7A283B;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:12px 16px;border-radius:8px;text-align:center;'>📞 Appeler le Client</a>" +
    "                  </td>" +
    "                </tr>" +
    "              </table>" +
    (sheetUrl ? ("<div style='text-align:center;margin-top:12px;'><a href='" + sheetUrl + "' target='_blank' style='color:#4b5563;font-size:12px;text-decoration:underline;'>📊 Ouvrir le Google Sheet / Tableau de bord</a></div>") : "") +
    "            </td>" +
    "          </tr>" +
    "          <!-- FOOTER -->" +
    "          <tr>" +
    "            <td style='background:#f9fafb;padding:16px;text-align:center;color:#9ca3af;font-size:11px;border-top:1px solid #f3f4f6;'>" +
    "              Système de commande en ligne Oryven Maroc • www.oryven.ma<br/>" +
    "              Email envoyé automatiquement à " + recipientEmail + "" +
    "            </td>" +
    "          </tr>" +
    "        </table>" +
    "      </td>" +
    "    </tr>" +
    "  </table>" +
    "</body>" +
    "</html>";

  var plainBody = "🌸 NOUVELLE COMMANDE ORYVEN #" + orderId + "\\n" +
    "--------------------------------------------------\\n" +
    "Montant total : " + amount + " (Paiement à la livraison)\\n" +
    "Date : " + dateStr + "\\n\\n" +
    "CLIENT :\\n" +
    "- Nom : " + clientName + "\\n" +
    "- Téléphone : " + rawPhone + "\\n" +
    "- Ville : " + city + "\\n" +
    "- Adresse : " + address + "\\n\\n" +
    "COMMANDE :\\n" +
    "- Produit : " + prodName + "\\n" +
    "- Offre : " + offer + "\\n" +
    "- Quantité : " + qty + "\\n" +
    "- Variantes : " + variants + "\\n\\n" +
    "ACTIONS RAPIDES :\\n" +
    "- WhatsApp : " + waLink + "\\n" +
    "- Appeler : tel:" + rawPhone + "\\n\\n" +
    (sheetUrl ? ("- Google Sheet : " + sheetUrl + "\\n\\n") : "") +
    "Notification automatique envoyée à " + recipientEmail;

  try {
    MailApp.sendEmail({
      to: recipientEmail,
      subject: subject,
      body: plainBody,
      htmlBody: htmlBody
    });
    Logger.log("Email envoyé avec succès via MailApp à " + recipientEmail);
  } catch (errMailApp) {
    Logger.log("MailApp a échoué (" + errMailApp.toString() + "). Tentative avec GmailApp...");
    try {
      GmailApp.sendEmail(recipientEmail, subject, plainBody, {
        htmlBody: htmlBody
      });
      Logger.log("Email envoyé avec succès via GmailApp à " + recipientEmail);
    } catch (errGmailApp) {
      Logger.log("Échec GmailApp également: " + errGmailApp.toString());
      throw errGmailApp;
    }
  }
}

/**
 * ⚡ TESTEZ CETTE FONCTION EN UN CLIC POUR DÉBLOQUER LES AUTORISATIONS GOOGLE !
 * Dans l'éditeur Apps Script :
 * 1. Choisissez "testerEnvoiEmailNotification" dans la barre d'outils en haut.
 * 2. Cliquez sur "▷ Exécuter".
 * 3. Validez la fenêtre "Autorisation requise" (Accorder l'accès).
 */
function testerEnvoiEmailNotification() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var tz = ss ? ss.getSpreadsheetTimeZone() : "GMT+1";
  var testOrder = {
    orderId: "TEST-EMAIL-" + Math.floor(Math.random() * 9000 + 1000),
    fullName: "Client Test Oryven",
    phone: "0661234567",
    city: "Casablanca",
    address: "Boulevard d'Anfa",
    productName: "Oryven Tote Bag 28L",
    offerTitle: "Pack Solo (1 Sac)",
    quantity: 1,
    variants: "Toile Écru Naturelle",
    totalAmount: 369,
    date: Utilities.formatDate(new Date(), tz, "dd/MM/yyyy HH:mm")
  };

  Logger.log("=== TEST D'ENVOI D'EMAIL NOTIFICATION ===");
  Logger.log("Destinataire configuré : " + NOTIFICATION_EMAIL);
  sendOrderEmailNotification(testOrder, NOTIFICATION_EMAIL);
  Logger.log("✅ Email envoyé avec succès ! Vérifiez votre boîte de réception ou vos spams.");
}

/**
 * Fonction de test manuelle exécutable directement depuis l'éditeur Apps Script
 */
function testerCreationFeuilles() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var tz = ss ? ss.getSpreadsheetTimeZone() : "GMT+1";
  var now = new Date();
  var todayStr = Utilities.formatDate(now, tz, "dd/MM/yyyy HH:mm");
  var yesterdayDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  var yesterdayStr = Utilities.formatDate(yesterdayDate, tz, "dd/MM/yyyy HH:mm");
  var j2Date = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
  var j2Str = Utilities.formatDate(j2Date, tz, "dd/MM/yyyy HH:mm");

  var e = {
    postData: {
      contents: JSON.stringify([
        {
          date: todayStr,
          sheetName: "Bandeau",
          orderId: "TEST-001",
          fullName: "Sara Alami (Test)",
          phone: "0661112233",
          city: "Casablanca",
          address: "Gauthier",
          productName: "Oryven Yoga Headband",
          offerTitle: "Duo Collection (2 Bandeaux)",
          quantity: 2,
          variants: "1x Lavande, 1x Bleu",
          totalAmount: 289,
          orderStatus: "Confirmé",
          deliveryStatus: "Livré"
        },
        {
          date: todayStr,
          sheetName: "Visière",
          orderId: "TEST-002",
          fullName: "Lina Berrada (Test)",
          phone: "0662223344",
          city: "Rabat",
          address: "Agdal",
          productName: "Oryven Visor UPF 50+",
          offerTitle: "Solo (1 Visière)",
          quantity: 1,
          variants: "Bleu",
          totalAmount: 199,
          orderStatus: "Confirmé",
          deliveryStatus: "En préparation"
        },
        {
          date: todayStr,
          sheetName: "Tote Bag",
          orderId: "TEST-003",
          fullName: "Ghita Bennani (Test)",
          phone: "0663334455",
          city: "Marrakech",
          address: "Guéliz",
          productName: "Oryven Tote Bag 28L",
          offerTitle: "Pack Solo (1 Sac)",
          quantity: 1,
          variants: "Toile Écru Naturelle",
          totalAmount: 369,
          orderStatus: "Confirmé",
          deliveryStatus: "Expédié"
        },
        {
          date: yesterdayStr,
          sheetName: "Chaussettes",
          orderId: "TEST-004",
          fullName: "Yasmine Tazi (Test)",
          phone: "0664445566",
          city: "Tanger",
          address: "Malabata",
          productName: "Oryven Non-Slip Grip Socks",
          offerTitle: "Duo (2 Paires)",
          quantity: 2,
          variants: "1x Blanc, 1x Noir",
          totalAmount: 179,
          orderStatus: "Confirmé",
          deliveryStatus: "Livré"
        },
        {
          date: todayStr,
          sheetName: "Hoodie",
          orderId: "TEST-005",
          fullName: "Salma Berrada (Test)",
          phone: "0666778899",
          city: "Casablanca",
          address: "Maarif",
          productName: "Oryven Hoodie Oversize",
          offerTitle: "Pack Solo (1 Hoodie)",
          quantity: 1,
          variants: "Taille M",
          totalAmount: 299,
          orderStatus: "Confirmé",
          deliveryStatus: "En attente"
        },
        {
          date: todayStr,
          sheetName: "Pack Trio",
          orderId: "TEST-006",
          fullName: "Nadia Idrissi (Test)",
          phone: "0667889900",
          city: "Rabat",
          address: "Hay Riad",
          productName: "Pack Trio Oryven (1 Tote Bag + 2 Bandeaux)",
          offerTitle: "Pack Trio (1 Tote Bag + 2 Bandeaux)",
          quantity: 1,
          variants: "Sac : Camouflage Signature, 1er Bandeau : Bordeaux, 2ème Bandeau : Bleu Roi",
          totalAmount: 530,
          orderStatus: "Nouveau",
          deliveryStatus: "En attente"
        },
        {
          date: j2Str,
          sheetName: "Pack 4 Produits",
          orderId: "TEST-007",
          fullName: "Kawtar Fassi (Test)",
          phone: "0665556677",
          city: "Casablanca",
          address: "Anfa",
          productName: "Pack Complet Oryven (4 Produits)",
          offerTitle: "Pack Solo Essentiels",
          quantity: 4,
          variants: "Visière: Noir, Sac: Écru, 1er Bandeau: Bleu, 2ème Bandeau: Blanc",
          totalAmount: 590,
          orderStatus: "Nouveau",
          deliveryStatus: "En attente"
        }
      ])
    }
  };
  doPost(e);
}
`;
