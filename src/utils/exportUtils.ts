import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  ALL_STAGES,
  Company,
  CompetencePeriod,
  MonthlyRecord,
  MovementType,
} from '../types/fiscal';
import {
  formatCnpjInput,
  getCompanyProgress,
  normalizeCnpjDigits,
} from './fiscalHelpers';

export function exportToExcel(
  competence: CompetencePeriod,
  companies: Company[]
): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Escrituração (espelho estruturado da planilha)
  const groupRow = [
    'CLIENTE',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    'MUNICIPAL',
    '',
    '',
    '',
    '',
    '',
    '',
    'ESTADUAL',
    '',
    '',
    '',
    '',
    '',
    'APURAÇÃO',
    'PROGRESSO',
  ];

  const headerRow = [
    'Mov',
    'CNPJ',
    'EMPRESAS',
    'REGIME',
    'Certificado',
    'Município',
    'UF',
    'Login Prefeitura',
    'Login Estado',
    'Comp',
    'ACESSO',
    'DAM ISS',
    'Conf. Pres.',
    'Conf. Tom.',
    'IRRF',
    'INSS RET',
    'CSRF',
    'ACESSO 2',
    'Conf. Emit.',
    'Conf. Dest.',
    'Reclassificação',
    'DIFAL / ATP / ATT',
    'ICMS NORMAL',
    'Dt. Fech',
    'Conclusão (%)',
  ];

  const dataRows = companies.map((company) => {
    const rec = competence.records[company.id];
    const progress = getCompanyProgress(rec);
    return [
      rec?.movimento || company.movimentoPadrao,
      company.cnpj,
      company.razaoSocial,
      company.regime,
      company.certificadoValidade,
      company.municipio,
      company.uf,
      company.loginPrefeitura,
      company.loginEstado,
      competence.label,
      rec?.acesso || 'Pendente',
      rec?.damIss || 'Pendente',
      rec?.confPres || 'Pendente',
      rec?.confTom || 'Pendente',
      rec?.irrf || 'Pendente',
      rec?.inssRet || 'Pendente',
      rec?.csrf || 'Pendente',
      rec?.acessoEstado || 'Pendente',
      rec?.confEmit || 'Pendente',
      rec?.confDest || 'Pendente',
      rec?.reclassificacao || 'Pendente',
      rec?.difalAtpAtt || 'Pendente',
      rec?.icmsNormal || 'Pendente',
      rec?.dtFechamento || '',
      `${progress.percentage}%`,
    ];
  });

  const ws1 = XLSX.utils.aoa_to_sheet([groupRow, headerRow, ...dataRows]);

  ws1['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 9 } },
    { s: { r: 0, c: 10 }, e: { r: 0, c: 16 } },
    { s: { r: 0, c: 17 }, e: { r: 0, c: 22 } },
  ];

  ws1['!cols'] = [
    { wch: 10 },
    { wch: 20 },
    { wch: 44 },
    { wch: 18 },
    { wch: 13 },
    { wch: 18 },
    { wch: 5 },
    { wch: 22 },
    { wch: 16 },
    { wch: 10 },
    { wch: 13 },
    { wch: 13 },
    { wch: 13 },
    { wch: 13 },
    { wch: 13 },
    { wch: 13 },
    { wch: 13 },
    { wch: 13 },
    { wch: 13 },
    { wch: 13 },
    { wch: 15 },
    { wch: 22 },
    { wch: 18 },
    { wch: 11 },
    { wch: 13 },
  ];

  XLSX.utils.book_append_sheet(wb, ws1, 'Escrituração');

  // Sheet 2: Central de Empresas & Contatos
  const centralHeader = [
    'CNPJ',
    'Razão Social',
    'Regime',
    'Movimento Padrão',
    'Validade Certificado',
    'Município',
    'UF',
    'Login Prefeitura',
    'Login Estado',
    'Contato',
    'Telefone',
    'E-mail',
    'Alíquotas / Notas',
    'Observações',
  ];

  const centralRows = companies.map((c) => [
    c.cnpj,
    c.razaoSocial,
    c.regime,
    c.movimentoPadrao,
    c.certificadoValidade,
    c.municipio,
    c.uf,
    c.loginPrefeitura,
    c.loginEstado,
    c.contatoNome || '',
    c.contatoTelefone || '',
    c.contatoEmail || '',
    c.aliquotaNota || '',
    c.observacoes || '',
  ]);

  const ws2 = XLSX.utils.aoa_to_sheet([centralHeader, ...centralRows]);
  ws2['!cols'] = [
    { wch: 20 },
    { wch: 42 },
    { wch: 18 },
    { wch: 16 },
    { wch: 18 },
    { wch: 18 },
    { wch: 5 },
    { wch: 22 },
    { wch: 18 },
    { wch: 24 },
    { wch: 18 },
    { wch: 28 },
    { wch: 34 },
    { wch: 36 },
  ];
  XLSX.utils.book_append_sheet(wb, ws2, 'Central de Empresas');

  const safeComp = competence.label.replace(/[/\\?*:[\]]/g, '-');
  XLSX.writeFile(wb, `Escrituracao_Fiscal_${safeComp}.xlsx`);
}

export function exportToPDF(
  competence: CompetencePeriod,
  companies: Company[]
): void {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const totalCompanies = companies.length;
  let closedCount = 0;
  let pendingTotal = 0;
  let attentionTotal = 0;

  companies.forEach((c) => {
    const p = getCompanyProgress(competence.records[c.id]);
    if (p.isClosed) closedCount++;
    pendingTotal += p.pendingCount;
    attentionTotal += p.attentionCount;
  });

  const avgPct = totalCompanies
    ? Math.round(
        companies.reduce(
          (acc, c) => acc + getCompanyProgress(competence.records[c.id]).percentage,
          0
        ) / totalCompanies
      )
    : 0;

  // Header
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 297, 22, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Controle de Escrituração Fiscal', 12, 10);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Competência: ${competence.label.toUpperCase()}   |   Empresas: ${totalCompanies}   |   Concluídas: ${closedCount} (${avgPct}% médio)   |   Pendências: ${pendingTotal}   |   Atenção: ${attentionTotal}`,
    12,
    17
  );

  const generatedAt = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  doc.text(`Gerado em ${generatedAt}`, 285, 17, { align: 'right' });

  const head = [
    [
      'Mov',
      'CNPJ',
      'Empresa',
      'Regime',
      'Município/UF',
      'Login Pref.',
      'ACESSO',
      'DAM ISS',
      'Conf.Pres',
      'Conf.Tom',
      'IRRF',
      'INSS',
      'CSRF',
      'Est.Ac',
      'Emit.',
      'Dest.',
      'Reclass.',
      'DIFAL',
      'ICMS',
      'Fech.',
    ],
  ];

  const body = companies.map((company) => {
    const rec = competence.records[company.id];
    const shortName =
      company.razaoSocial.length > 26
        ? company.razaoSocial.slice(0, 25) + '…'
        : company.razaoSocial;
    return [
      rec?.movimento || company.movimentoPadrao,
      company.cnpj,
      shortName,
      company.regime,
      `${company.municipio}/${company.uf}`,
      company.loginPrefeitura,
      rec?.acesso || 'Pendente',
      rec?.damIss || 'Pendente',
      rec?.confPres || 'Pendente',
      rec?.confTom || 'Pendente',
      rec?.irrf || 'Pendente',
      rec?.inssRet || 'Pendente',
      rec?.csrf || 'Pendente',
      rec?.acessoEstado || 'Pendente',
      rec?.confEmit || 'Pendente',
      rec?.confDest || 'Pendente',
      rec?.reclassificacao || 'Pendente',
      rec?.difalAtpAtt || 'Pendente',
      rec?.icmsNormal || 'Pendente',
      rec?.dtFechamento || '-',
    ];
  });

  autoTable(doc, {
    head,
    body,
    startY: 26,
    margin: { left: 8, right: 8, bottom: 12 },
    theme: 'grid',
    styles: {
      fontSize: 6.2,
      cellPadding: 1.4,
      lineColor: [226, 232, 240],
      lineWidth: 0.15,
      textColor: [30, 41, 59],
      overflow: 'ellipsize',
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 6.2,
    },
    columnStyles: {
      0: { cellWidth: 11 },
      1: { cellWidth: 23 },
      2: { cellWidth: 34 },
      3: { cellWidth: 14 },
      4: { cellWidth: 18 },
      5: { cellWidth: 18 },
      19: { cellWidth: 10, halign: 'center' },
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index >= 6 && data.column.index <= 18) {
        const val = String(data.cell.raw || '').toLowerCase();
        if (val === 'ok') {
          data.cell.styles.fillColor = [236, 253, 245];
          data.cell.styles.textColor = [21, 128, 61];
        } else if (val === 'prestado' || val === 'tomado' || val === 'ambos') {
          data.cell.styles.fillColor = [239, 246, 255];
          data.cell.styles.textColor = [29, 78, 216];
        } else if (val === 'importar' || val.includes('conferir') || val === 'moacir') {
          data.cell.styles.fillColor = [255, 251, 235];
          data.cell.styles.textColor = [180, 83, 9];
          data.cell.styles.fontStyle = 'bold';
        } else if (val === 'pendente') {
          data.cell.styles.fillColor = [254, 242, 242];
          data.cell.styles.textColor = [185, 28, 28];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
    didDrawPage() {
      const pageCount = doc.getNumberOfPages();
      const pageNumber = doc.getCurrentPageInfo().pageNumber;
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `EscrituraFlow · Relatório de Escrituração Fiscal (${competence.label})`,
        8,
        204
      );
      doc.text(`Página ${pageNumber} de ${pageCount}`, 289, 204, {
        align: 'right',
      });
    },
  });

  const safeComp = competence.label.replace(/[/\\?*:[\]]/g, '-');
  doc.save(`Escrituracao_Fiscal_${safeComp}.pdf`);
}

export interface ParsedImportRow {
  company: Omit<Company, 'id' | 'createdAt' | 'ativa'>;
  record: Omit<MonthlyRecord, 'companyId'>;
}

export interface ParsedImportResult {
  rows: ParsedImportRow[];
  detectedColumns: string[];
  warnings: string[];
}

function normalizeHeader(h: unknown): string {
  return String(h || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function excelSerialToBrDate(value: unknown): string {
  if (typeof value === 'number' && value > 0) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${String(parsed.d).padStart(2, '0')}/${String(parsed.m).padStart(2, '0')}/${parsed.y}`;
    }
  }
  const str = String(value || '').trim();
  if (!str) return '01/01/1900';
  return str;
}

export async function parseSpreadsheetImport(
  file: File
): Promise<ParsedImportResult> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = wb.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('Planilha vazia ou sem abas válidas.');
  }

  const sheet = wb.Sheets[firstSheetName];
  const aoa = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });

  // Find header row (contains CNPJ or EMPRESAS)
  let headerIdx = -1;
  for (let i = 0; i < Math.min(aoa.length, 10); i++) {
    const rowNorm = aoa[i].map(normalizeHeader);
    if (
      rowNorm.includes('cnpj') ||
      rowNorm.includes('empresas') ||
      rowNorm.includes('empresa') ||
      rowNorm.includes('razaosocial')
    ) {
      headerIdx = i;
      break;
    }
  }

  if (headerIdx === -1) {
    throw new Error(
      'Não encontramos colunas reconhecíveis (como CNPJ ou EMPRESAS) nas primeiras linhas do arquivo.'
    );
  }

  const rawHeaders = aoa[headerIdx].map((h) => String(h || '').trim());
  const normHeaders = rawHeaders.map(normalizeHeader);

  const findCol = (aliases: string[]): number => {
    for (const alias of aliases) {
      const idx = normHeaders.indexOf(alias);
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const colMap = {
    mov: findCol(['mov', 'movimento', 'movimentopadrao']),
    cnpj: findCol(['cnpj']),
    empresa: findCol(['empresas', 'empresa', 'razaosocial', 'cliente', 'nome']),
    regime: findCol(['regime', 'regimetributario']),
    cert: findCol(['certificado', 'validadecertificado', 'cert']),
    municipio: findCol(['municipio', 'cidade']),
    uf: findCol(['uf', 'estado']),
    loginPref: findCol(['loginprefeitura', 'prefeitura', 'loginpref']),
    loginEst: findCol(['loginestado', 'loginestadual', 'loginsefaz', 'inscricaoestadual']),
    acesso: findCol(['acesso', 'acessomunicipal']),
    damIss: findCol(['damiss', 'iss']),
    confPres: findCol(['confpres', 'confprestados', 'conferenciaprestados']),
    confTom: findCol(['conftom', 'conftomados', 'conferenciatomados']),
    irrf: findCol(['irrf']),
    inssRet: findCol(['inssret', 'inss']),
    csrf: findCol(['csrf']),
    acessoEst: findCol(['acesso2', 'acessoestado', 'acessosefaz']),
    confEmit: findCol(['confemit', 'confemitidas']),
    confDest: findCol(['confdest', 'confdestinadas']),
    reclass: findCol(['reclassificacao', 'reclass']),
    difal: findCol(['difalatpatt', 'difal', 'difalatp']),
    icms: findCol(['icmsnormal', 'icms']),
    dtFech: findCol(['dtfech', 'dtfechamento', 'fechamento', 'datafechamento']),
    contatoNome: findCol(['contato', 'contatonome', 'responsavel']),
    contatoTel: findCol(['telefone', 'celular', 'whatsapp']),
    contatoEmail: findCol(['email']),
    aliquota: findCol(['aliquota', 'aliquotas', 'aliquotasnotas']),
  };

  const detectedColumns = rawHeaders.filter(Boolean);
  const warnings: string[] = [];
  if (colMap.empresa === -1 && colMap.cnpj === -1) {
    throw new Error('Colunas obrigatórias EMPRESAS ou CNPJ não encontradas.');
  }

  const rows: ParsedImportRow[] = [];
  for (let r = headerIdx + 1; r < aoa.length; r++) {
    const row = aoa[r];
    if (!row || row.every((cell) => String(cell || '').trim() === '')) continue;

    const get = (idx: number, fallback = ''): string =>
      idx >= 0 && row[idx] !== undefined ? String(row[idx]).trim() : fallback;

    const rawName = get(colMap.empresa);
    const rawCnpj = get(colMap.cnpj);
    if (!rawName && !rawCnpj) continue;

    const digits = normalizeCnpjDigits(rawCnpj);
    const formattedCnpj = digits.length === 14 ? formatCnpjInput(digits) : rawCnpj || '00.000.000/0000-00';

    const rawMov = get(colMap.mov, 'Com Mov').toLowerCase();
    const movimento: MovementType = rawMov.includes('sem') ? 'Sem Mov' : 'Com Mov';

    const certVal =
      colMap.cert >= 0 ? excelSerialToBrDate(row[colMap.cert]) : '01/01/1900';

    const stageVal = (idx: number, def = 'Pendente') => get(idx, def) || def;

    rows.push({
      company: {
        razaoSocial: rawName || `Empresa ${formattedCnpj}`,
        cnpj: formattedCnpj,
        movimentoPadrao: movimento,
        regime: get(colMap.regime, 'SN - III') || 'SN - III',
        certificadoValidade: certVal,
        municipio: get(colMap.municipio, 'Salvador') || 'Salvador',
        uf: (get(colMap.uf, 'BA') || 'BA').toUpperCase().slice(0, 2),
        loginPrefeitura: get(colMap.loginPref, 'CNPJ') || 'CNPJ',
        loginEstado: get(colMap.loginEst, 'Não Tem') || 'Não Tem',
        contatoNome: get(colMap.contatoNome),
        contatoTelefone: get(colMap.contatoTel),
        contatoEmail: get(colMap.contatoEmail),
        aliquotaNota: get(colMap.aliquota),
        observacoes: '',
      },
      record: {
        movimento,
        acesso: stageVal(colMap.acesso),
        damIss: stageVal(colMap.damIss),
        confPres: stageVal(colMap.confPres),
        confTom: stageVal(colMap.confTom),
        irrf: stageVal(colMap.irrf),
        inssRet: stageVal(colMap.inssRet),
        csrf: stageVal(colMap.csrf),
        acessoEstado: stageVal(colMap.acessoEst),
        confEmit: stageVal(colMap.confEmit),
        confDest: stageVal(colMap.confDest),
        reclassificacao: stageVal(colMap.reclass),
        difalAtpAtt: stageVal(colMap.difal),
        icmsNormal: stageVal(colMap.icms),
        dtFechamento: get(colMap.dtFech),
      },
    });
  }

  if (rows.length === 0) {
    warnings.push('Nenhuma linha com dados válidos foi encontrada abaixo do cabeçalho.');
  }

  return { rows, detectedColumns, warnings };
}

export function createDefaultMonthlyRecord(
  company: Company,
  previousRecord?: MonthlyRecord,
  mode: 'clean' | 'clone_structural' = 'clone_structural'
): MonthlyRecord {
  const isSn = company.regime.toUpperCase().startsWith('SN');
  const isIsentaOrLp =
    company.regime.toUpperCase() === 'LP' || company.regime.toUpperCase() === 'IS';
  const noStateLogin =
    !company.loginEstado ||
    company.loginEstado.toLowerCase().includes('não tem') ||
    company.loginEstado.toLowerCase().includes('nao tem') ||
    company.loginEstado.toLowerCase().includes('sem acesso');

  if (mode === 'clone_structural' && previousRecord) {
    const keepIfStructural = (val: string) => {
      const low = (val || '').toLowerCase();
      if (
        low === 'sem acesso' ||
        low === 'simples nacional' ||
        low === 'não contribuinte' ||
        low === 'nao contribuinte'
      ) {
        return val;
      }
      return 'Pendente';
    };

    return {
      companyId: company.id,
      movimento: company.movimentoPadrao,
      acesso: keepIfStructural(previousRecord.acesso),
      damIss: keepIfStructural(previousRecord.damIss),
      confPres: keepIfStructural(previousRecord.confPres),
      confTom: keepIfStructural(previousRecord.confTom),
      irrf: 'Pendente',
      inssRet: keepIfStructural(previousRecord.inssRet),
      csrf: 'Pendente',
      acessoEstado: keepIfStructural(previousRecord.acessoEstado),
      confEmit: keepIfStructural(previousRecord.confEmit),
      confDest: keepIfStructural(previousRecord.confDest),
      reclassificacao: 'Pendente',
      difalAtpAtt: 'Pendente',
      icmsNormal: keepIfStructural(previousRecord.icmsNormal),
      dtFechamento: '',
    };
  }

  return {
    companyId: company.id,
    movimento: company.movimentoPadrao,
    acesso: 'Pendente',
    damIss: 'Pendente',
    confPres: 'Pendente',
    confTom: 'Pendente',
    irrf: 'Pendente',
    inssRet: 'Pendente',
    csrf: 'Pendente',
    acessoEstado: noStateLogin ? 'Sem Acesso' : 'Pendente',
    confEmit: noStateLogin ? 'Sem Acesso' : 'Pendente',
    confDest: noStateLogin ? 'Sem Acesso' : 'Pendente',
    reclassificacao: 'Pendente',
    difalAtpAtt: 'Pendente',
    icmsNormal: isSn
      ? 'Simples Nacional'
      : isIsentaOrLp
        ? 'Não Contribuinte'
        : 'Pendente',
    dtFechamento: '',
  };
}

export function getAllStageKeys() {
  return ALL_STAGES.map((s) => s.key);
}
