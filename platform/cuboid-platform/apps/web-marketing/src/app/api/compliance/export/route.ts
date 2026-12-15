import { NextRequest, NextResponse } from 'next/server';
import { getLedger } from '@/lib/engine/store';

export const dynamic = 'force-dynamic';

function escapeCsv(val: string | number | undefined): string {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeXml(val: string | number | undefined): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function GET(req: NextRequest) {
  const format = req.nextUrl.searchParams.get('format') ?? 'summary';
  const ledger = getLedger();
  const deals = ledger.deals;

  if (format === 'fxbt-csv') {
    const header = [
      'Receipt_No',
      'Trade_Date',
      'BDC_Name',
      'CBN_License_No',
      'BDC_Tier',
      'State',
      'Side',
      'Currency',
      'Amount_FX',
      'Rate_NGN',
      'Total_NGN',
      'Channel',
      'Purpose_Code',
      'Customer_Name',
      'Customer_BVN',
      'Customer_TIN',
      'ID_Type',
      'ID_Number',
      'NIP_Session_IDs',
      'Status',
      'Audit_Hash',
    ].join(',');

    const rows = deals.map((d) =>
      [
        d.receiptNo,
        d.createdAt,
        d.bdcName,
        d.bdcLicenseNo,
        d.bdcTier,
        d.state,
        d.side,
        d.currency,
        d.amount,
        d.rate,
        d.totalNgn,
        d.channel,
        d.purposeCode,
        d.customerName,
        d.customerBvn ?? 'PENDING',
        d.customerTin ?? 'PENDING',
        d.customerIdType ?? 'PENDING',
        d.customerIdNumber ?? 'PENDING',
        d.tranches.map((t) => t.nipSessionId).join('|') || 'NONE',
        d.status,
        d.auditHash,
      ]
        .map(escapeCsv)
        .join(',')
    );

    return new NextResponse([header, ...rows].join('\n'), {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="cbn-fxbt-report-2026.csv"',
      },
    });
  }

  if (format === 'goaml-xml') {
    const transactionsXml = deals
      .map(
        (d) => `  <transaction>
    <transactionnumber>${escapeXml(d.receiptNo)}</transactionnumber>
    <date_transaction>${escapeXml(d.createdAt)}</date_transaction>
    <transmode_code>${d.channel === 'CASH' ? 'C' : 'B'}</transmode_code>
    <amount_local>${escapeXml(d.totalNgn)}</amount_local>
    <t_foreign_currency>
      <foreign_currency_code>${escapeXml(d.currency)}</foreign_currency_code>
      <foreign_amount>${escapeXml(d.amount)}</foreign_amount>
      <foreign_exchange_rate>${escapeXml(d.rate)}</foreign_exchange_rate>
    </t_foreign_currency>
    <involved_parties>
      <party>
        <role>CUSTOMER</role>
        <name>${escapeXml(d.customerName)}</name>
        <bvn>${escapeXml(d.customerBvn ?? 'MISSING')}</bvn>
        <tin>${escapeXml(d.customerTin ?? 'MISSING')}</tin>
        <id_type>${escapeXml(d.customerIdType ?? 'MISSING')}</id_type>
        <id_number>${escapeXml(d.customerIdNumber ?? 'MISSING')}</id_number>
      </party>
      <party>
        <role>BDC_OPERATOR</role>
        <name>${escapeXml(d.bdcName)}</name>
        <license>${escapeXml(d.bdcLicenseNo)}</license>
        <state>${escapeXml(d.state)}</state>
      </party>
    </involved_parties>
    <comments>CBN Purpose: ${escapeXml(d.purposeCode)} | Audit: ${escapeXml(d.auditHash)}</comments>
  </transaction>`
      )
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<report>
  <rentity_id>CUBOID-CBN-BDC-DESK</rentity_id>
  <submission_code>CTR</submission_code>
  <report_code>CTR_FX_2026</report_code>
  <submission_date>${new Date().toISOString()}</submission_date>
  <currency_code_local>NGN</currency_code_local>
${transactionsXml}
</report>`;

    return new NextResponse(xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Content-Disposition': 'attachment; filename="nfiu-goaml-ctr-2026.xml"',
      },
    });
  }

  const readyCount = deals.filter(
    (d) => Boolean(d.customerBvn && d.customerIdNumber && d.tranches.length > 0)
  ).length;

  return NextResponse.json({
    success: true,
    data: {
      totalDeals: deals.length,
      fxbtReadyCount: readyCount,
      pendingKycCount: deals.length - readyCount,
      umbrellaAgents: ledger.umbrellaAgents,
      deals: deals.map((d) => ({
        id: d.id,
        receiptNo: d.receiptNo,
        customerName: d.customerName,
        bdcName: d.bdcName,
        currency: d.currency,
        amount: d.amount,
        totalNgn: d.totalNgn,
        hasBvn: Boolean(d.customerBvn),
        hasTin: Boolean(d.customerTin),
        hasId: Boolean(d.customerIdNumber),
        hasNipProof: d.tranches.length > 0,
        status: d.status,
      })),
    },
  });
}
