import { Platform, Alert } from 'react-native';

const getStatusColor = (expiryDate: string) => {
  if (!expiryDate) return { bg: '#F3F4F6', text: '#6B7280', label: 'Unknown' };
  const today = new Date();
  const expiry = new Date(expiryDate);
  const daysLeft = (expiry.getTime() - today.getTime()) / (1000 * 3600 * 24);
  if (daysLeft < 0) return { bg: '#FEE2E2', text: '#DC2626', label: 'Expired' };
  if (daysLeft < 30) return { bg: '#FEF3C7', text: '#D97706', label: 'Expiring Soon' };
  return { bg: '#D1FAE5', text: '#059669', label: 'Active' };
};

export const PDFService = {
  async generateWarrantyPDF(warranty: any) {
    try {
      const Print = require('expo-print');
      const Sharing = require('expo-sharing');

      // Resolve field names from both flat and metadata-nested structures
      const title = warranty.title || warranty.metadata?.title || 'Warranty Details';
      const provider = warranty.provider || warranty.metadata?.brand || warranty.metadata?.provider || '';
      const category = warranty.category || warranty.metadata?.category || 'General';
      const purchaseDate = warranty.purchase_date
        ? new Date(warranty.purchase_date).toLocaleDateString()
        : warranty.metadata?.purchaseDate || 'N/A';
      const expiryDate = warranty.expiry_date
        ? new Date(warranty.expiry_date).toLocaleDateString()
        : 'N/A';
      const notes = warranty.notes || warranty.metadata?.description || '';
      const tags: string[] = warranty.tags || warranty.metadata?.tags || [];
      const status = getStatusColor(warranty.expiry_date);

      // Resolve image: first image document or product_image field
      let imageHtml = '';
      const imageDoc = (warranty.documents || []).find(
        (d: any) => d.document_type?.includes('image') && d.file_url
      );
      const imageUrl = imageDoc?.file_url || warranty.product_image_url || '';
      if (imageUrl) {
        imageHtml = `<img src="${imageUrl}" style="width:120px;height:120px;object-fit:cover;border-radius:12px;margin-bottom:12px;" />`;
      }

      const tagsHtml =
        tags.length > 0
          ? `<div class="tags-row">${tags
              .map((t: string) => `<span class="tag">${t}</span>`)
              .join('')}</div>`
          : '';

      const html = `
        <html>
          <head>
            <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no" />
            <style>
              * { box-sizing: border-box; }
              body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 40px; color: #1F2937; background: #fff; }
              .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #2563EB; padding-bottom: 20px; margin-bottom: 30px; }
              .logo-text { font-size: 22px; font-weight: bold; color: #2563EB; letter-spacing: 1px; }
              .badge { display: inline-block; padding: 4px 14px; border-radius: 6px; font-size: 12px; font-weight: bold; background: #DBEAFE; color: #1D4ED8; }
              .product-hero { display: flex; align-items: center; gap: 24px; background: #F8FAFC; border-radius: 14px; padding: 24px; margin-bottom: 28px; border: 1px solid #E5E7EB; }
              .product-info { flex: 1; }
              .product-title { font-size: 26px; font-weight: 800; color: #1F2937; margin-bottom: 4px; }
              .product-brand { font-size: 16px; color: #6B7280; margin-bottom: 8px; }
              .product-category { font-size: 13px; color: #9CA3AF; margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
              .status-badge { display: inline-block; padding: 5px 14px; border-radius: 20px; font-size: 13px; font-weight: 700; }
              .section { margin-bottom: 24px; }
              .section-title { font-size: 16px; font-weight: 700; color: #1F2937; margin-bottom: 12px; border-left: 4px solid #2563EB; padding-left: 10px; }
              .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
              .info-item { background: #F9FAFB; border-radius: 10px; padding: 14px; }
              .label { font-size: 11px; color: #9CA3AF; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
              .value { font-size: 15px; font-weight: 600; color: #1F2937; }
              .notes-box { background: #F0F9FF; border-radius: 10px; padding: 16px; border-left: 4px solid #38BDF8; font-size: 15px; color: #1F2937; line-height: 1.6; }
              .tags-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
              .tag { background: #EFF6FF; color: #2563EB; font-size: 12px; font-weight: 600; padding: 4px 12px; border-radius: 20px; border: 1px solid #BFDBFE; }
              .footer { margin-top: 50px; padding-top: 20px; border-top: 1px solid #E5E7EB; text-align: center; font-size: 11px; color: #9CA3AF; }
            </style>
          </head>
          <body>
            <div class="header">
              <div class="logo-text">CHECK MY WARRANTY</div>
              <div class="badge">OFFICIAL DOCUMENT</div>
            </div>

            <div class="product-hero">
              ${imageHtml}
              <div class="product-info">
                <div class="product-title">${title}</div>
                ${provider ? `<div class="product-brand">${provider}</div>` : ''}
                <div class="product-category">${category}</div>
                <span class="status-badge" style="background:${status.bg};color:${status.text};">${status.label}</span>
                ${tagsHtml}
              </div>
            </div>

            <div class="section">
              <div class="section-title">Warranty Information</div>
              <div class="grid">
                <div class="info-item">
                  <div class="label">Product / Title</div>
                  <div class="value">${title}</div>
                </div>
                ${provider ? `<div class="info-item"><div class="label">Brand / Provider</div><div class="value">${provider}</div></div>` : ''}
                <div class="info-item">
                  <div class="label">Category</div>
                  <div class="value">${category}</div>
                </div>
                <div class="info-item">
                  <div class="label">Purchase Date</div>
                  <div class="value">${purchaseDate}</div>
                </div>
                <div class="info-item">
                  <div class="label">Expiry Date</div>
                  <div class="value">${expiryDate}</div>
                </div>
                <div class="info-item">
                  <div class="label">Status</div>
                  <div class="value" style="color:${status.text};">${status.label}</div>
                </div>
                <div class="info-item">
                  <div class="label">Warranty ID</div>
                  <div class="value" style="font-size:12px;">${warranty.id}</div>
                </div>
              </div>
            </div>

            ${notes ? `
            <div class="section">
              <div class="section-title">Notes</div>
              <div class="notes-box">${notes}</div>
            </div>` : ''}

            <div class="footer">
              Generated on ${new Date().toLocaleString()} by Check My Warranty App.<br/>
              © ${new Date().getFullYear()} Check My Warranty. All rights reserved.
            </div>
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html, base64: false });

      if (Platform.OS === 'ios' || Platform.OS === 'android') {
        await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf', dialogTitle: `${title} — Warranty` });
      } else {
        await Print.printAsync({ html });
      }
    } catch (error) {
      console.error('Error generating warranty PDF:', error);
      Alert.alert('Error', 'Could not generate PDF. Please try again.');
    }
  },

  async generateVaultPDF(document: any, displayName: string) {
    try {
      const Print = require('expo-print');
      const Sharing = require('expo-sharing');

      const docType = (document.document_type || 'FILE').replace('application/', '').toUpperCase();
      const createdAt = document.created_at ? new Date(document.created_at).toLocaleString() : 'N/A';
      const category = document.category || 'Vault Document';
      const tags: string[] = document.tags || [];

      const isImage = document.document_type?.includes('image');
      let imageHtml = '';
      if (isImage && document.file_url) {
        imageHtml = `<img src="${document.file_url}" style="width:160px;height:160px;object-fit:cover;border-radius:12px;margin-bottom:16px;" />`;
      }

      const tagsHtml =
        tags.length > 0
          ? `<div class="tags-row">${tags.map((t: string) => `<span class="tag">${t}</span>`).join('')}</div>`
          : '';

      const html = `
        <html>
          <head>
            <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no" />
            <style>
              * { box-sizing: border-box; }
              body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 40px; color: #1F2937; background: #fff; }
              .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #7C3AED; padding-bottom: 20px; margin-bottom: 30px; }
              .logo-text { font-size: 22px; font-weight: bold; color: #7C3AED; letter-spacing: 1px; }
              .badge { display: inline-block; padding: 4px 14px; border-radius: 6px; font-size: 12px; font-weight: bold; background: #EDE9FE; color: #7C3AED; }
              .doc-hero { display: flex; flex-direction: column; align-items: center; background: #F8FAFC; border-radius: 14px; padding: 24px; margin-bottom: 28px; border: 1px solid #E5E7EB; }
              .doc-icon { width: 80px; height: 80px; background: #EDE9FE; border-radius: 16px; display: flex; align-items: center; justify-content: center; margin-bottom: 12px; font-size: 32px; }
              .doc-title { font-size: 26px; font-weight: 800; color: #1F2937; margin-bottom: 4px; text-align: center; }
              .doc-type { font-size: 13px; color: #9CA3AF; text-transform: uppercase; letter-spacing: 0.5px; }
              .section { margin-bottom: 24px; }
              .section-title { font-size: 16px; font-weight: 700; color: #1F2937; margin-bottom: 12px; border-left: 4px solid #7C3AED; padding-left: 10px; }
              .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
              .info-item { background: #F9FAFB; border-radius: 10px; padding: 14px; }
              .label { font-size: 11px; color: #9CA3AF; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
              .value { font-size: 15px; font-weight: 600; color: #1F2937; }
              .tags-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
              .tag { background: #EDE9FE; color: #7C3AED; font-size: 12px; font-weight: 600; padding: 4px 12px; border-radius: 20px; border: 1px solid #DDD6FE; }
              .footer { margin-top: 50px; padding-top: 20px; border-top: 1px solid #E5E7EB; text-align: center; font-size: 11px; color: #9CA3AF; }
            </style>
          </head>
          <body>
            <div class="header">
              <div class="logo-text">CHECK MY WARRANTY — VAULT</div>
              <div class="badge">SECURE DOCUMENT</div>
            </div>

            <div class="doc-hero">
              ${imageHtml}
              ${!isImage ? '<div class="doc-icon">📄</div>' : ''}
              <div class="doc-title">${displayName}</div>
              <div class="doc-type">${docType} • Vault</div>
              ${tagsHtml}
            </div>

            <div class="section">
              <div class="section-title">Document Details</div>
              <div class="grid">
                <div class="info-item">
                  <div class="label">Document Name</div>
                  <div class="value">${displayName}</div>
                </div>
                <div class="info-item">
                  <div class="label">File Type</div>
                  <div class="value">${docType}</div>
                </div>
                <div class="info-item">
                  <div class="label">Category</div>
                  <div class="value">${category}</div>
                </div>
                <div class="info-item">
                  <div class="label">Date Added</div>
                  <div class="value">${createdAt}</div>
                </div>
                <div class="info-item">
                  <div class="label">Document ID</div>
                  <div class="value" style="font-size:12px;">${document.id}</div>
                </div>
              </div>
            </div>

            <div class="footer">
              Generated on ${new Date().toLocaleString()} by Check My Warranty App.<br/>
              © ${new Date().getFullYear()} Check My Warranty. All rights reserved.
            </div>
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html, base64: false });

      if (Platform.OS === 'ios' || Platform.OS === 'android') {
        await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf', dialogTitle: `${displayName}` });
      } else {
        await Print.printAsync({ html });
      }
    } catch (error) {
      console.error('Error generating vault PDF:', error);
      Alert.alert('Error', 'Could not generate PDF. Please try again.');
    }
  },
};
