#!/usr/bin/env node
/**
 * Gera feriados-predefinidos/manifest.json a partir dos arquivos de conjunto.
 *
 * Cada conjunto (ex.: TJBA-2025-2026.json) traz as datas em "feriadosPersonalizados"
 * (a versão consolidada, em vigor), os dados do índice num bloco "meta" (sigla, esfera,
 * nome, descricao, links...) e, opcionalmente, o histórico "alteracoes": datas que um ato
 * incluiu ou retirou, com a vigência. O app usa o histórico para calcular pela versão em
 * vigor na data informada.
 *
 * Também calcula a "cobertura" ({de, ate}) a partir dos atos: o "ate" mais distante e o
 * início do ano do primeiro ato. Datas de janeiro do ano seguinte (fim do recesso) não
 * estendem a cobertura.
 * O manifest é sempre gerado por este script; não edite manifest.json à mão.
 *
 * dataAtualizacao: mantém a data anterior quando nada mudou no conjunto; quando as
 * datas ou o bloco meta mudam (comparando com --base-ref), grava a data de hoje.
 *
 * Uso:
 *   node scripts/gerar-manifest.js                    # gera (base: HEAD)
 *   node scripts/gerar-manifest.js --base-ref <sha>   # compara com outro commit
 *   node scripts/gerar-manifest.js --verificar        # só valida; não escreve nada
 *
 * Sem dependências externas. Requer git apenas para --base-ref.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const RAIZ = path.resolve(__dirname, '..');
const PASTA = path.join(RAIZ, 'feriados-predefinidos');
const MANIFEST = path.join(PASTA, 'manifest.json');
const PASTA_REL = 'feriados-predefinidos';

const args = process.argv.slice(2);
const VERIFICAR = args.includes('--verificar');
const baseIdx = args.indexOf('--base-ref');
const BASE_REF = baseIdx >= 0 ? args[baseIdx + 1] : 'HEAD';

const erros = [];
const avisos = [];

/* ---------- utilitários ---------- */
function dataValida(a, m, d) {
  const dt = new Date(Date.UTC(a, m - 1, d));
  return dt.getUTCFullYear() === a && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
function isoValida(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s));
  return !!m && dataValida(+m[1], +m[2], +m[3]);
}
function hojeBR() {
  const p = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric' })
    .formatToParts(new Date());
  const v = t => p.find(x => x.type === t).value;
  return `${v('day')}-${v('month')}-${v('year')}`;
}
function gitShow(ref, relPath) {
  try {
    return execFileSync('git', ['show', `${ref}:${relPath}`], { cwd: RAIZ, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch (e) {
    return null;
  }
}
function lerJSON(texto, nome) {
  try { return JSON.parse(texto); }
  catch (e) { erros.push(`${nome}: JSON inválido (${e.message}). Confira vírgulas, aspas e colchetes.`); return null; }
}

/* ---------- normalização (ordem de chaves estável) ---------- */
function normLinks(links) {
  return (links || []).map(l => {
    const o = { url: l.url, rotulo: l.rotulo };
    if (l.assunto !== undefined) o.assunto = l.assunto;
    if (l.desde !== undefined) o.desde = l.desde;
    if (l.ate !== undefined) o.ate = l.ate;
    if (l.datas !== undefined) o.datas = l.datas;
    return o;
  });
}
// Cobertura do conjunto pelos atos (mesma regra do app, em coberturaDoConjunto):
// fim = maior "ate"; início = "desde" mais antigo ou 1º de janeiro do ano do primeiro "ate".
// Sem "ate" em nenhum ato, usa a primeira e a última data do arquivo.
function cobertura(meta, feriados) {
  const links = meta.links || [];
  const ates = links.map(l => l.ate).filter(isoValida).sort();
  if (ates.length) {
    const desdes = links.map(l => l.desde).filter(isoValida).sort();
    const de = desdes.length && desdes[0] < `${ates[0].slice(0, 4)}-01-01` ? desdes[0] : `${ates[0].slice(0, 4)}-01-01`;
    return { de, ate: ates[ates.length - 1] };
  }
  const isos = (feriados || []).map(l => { const m = /^(\d{2})-(\d{2})-(\d{4})/.exec(l); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; }).filter(Boolean).sort();
  return isos.length ? { de: isos[0], ate: isos[isos.length - 1] } : null;
}
function entradaManifest(arquivo, meta, dataAtualizacao, dados) {
  const e = {
    id: meta.id || arquivo.replace(/\.json$/i, '').toLowerCase(),
    id2: meta.id2,
    arquivo,
    nome: meta.nome,
    descricao: meta.descricao,
    dataAtualizacao,
    ano: meta.ano,
    links: normLinks(meta.links)
  };
  if (meta.sigla) e.sigla = meta.sigla;
  if (meta.esfera) e.esfera = meta.esfera;
  const cob = cobertura(meta, dados.feriadosPersonalizados);
  if (cob) e.cobertura = cob;
  if (meta.ultimaAlteracao) e.ultimaAlteracao = meta.ultimaAlteracao;
  e.totalDatas = (dados.feriadosPersonalizados || []).length;
  if (Array.isArray(dados.alteracoes) && dados.alteracoes.length) e.totalAlteracoes = dados.alteracoes.length;
  return e;
}
// Só o que muda a contagem renova a data de atualização: as datas, o histórico e o alcance
// dos atos. Ajustes de texto (nome, descrição, sigla, assunto) não avisam os usuários como
// "atualização"; o app lê esses textos do manifest a cada verificação.
function assinatura(feriados, meta, alteracoes) {
  return JSON.stringify({
    feriados: feriados || [],
    alteracoes: alteracoes || [],
    links: (meta.links || []).map(l => ({ url: l.url, desde: l.desde, ate: l.ate, datas: l.datas }))
  });
}
const ESFERAS = ['superior', 'federal', 'trabalho', 'eleitoral', 'militar', 'estadual', 'municipal', 'outro'];

/* ---------- validação ---------- */
function validarConjunto(arquivo, dados) {
  const n = arquivo;
  if (!/^[A-Z0-9]+(-[A-Z0-9]+)*-\d{4}(-\d{4})?\.json$/.test(arquivo)) {
    avisos.push(`${n}: nome fora do padrão SIGLA-ANO.json (ex.: TJBA-2025-2026.json).`);
  }
  const lista = dados.feriadosPersonalizados;
  if (!Array.isArray(lista) || lista.length === 0) {
    erros.push(`${n}: "feriadosPersonalizados" precisa ser uma lista com ao menos uma data.`);
  } else {
    const vistos = new Set();
    lista.forEach((linha, i) => {
      const m = /^(\d{2})-(\d{2})-(\d{4}) (.+)$/.exec(linha);
      if (typeof linha !== 'string' || !m) {
        erros.push(`${n}: item ${i + 1} ("${linha}") fora do formato "DD-MM-AAAA Nome".`);
        return;
      }
      if (!dataValida(+m[3], +m[2], +m[1])) erros.push(`${n}: item ${i + 1} tem data inexistente (${m[1]}-${m[2]}-${m[3]}).`);
      if (vistos.has(linha)) avisos.push(`${n}: linha repetida "${linha}".`);
      vistos.add(linha);
    });
  }
  const meta = dados.meta;
  if (!meta || typeof meta !== 'object') {
    erros.push(`${n}: falta o bloco "meta" (id2, nome, descricao, ano, links).`);
    return false;
  }
  ['id2', 'nome', 'descricao', 'ano'].forEach(k => {
    if (typeof meta[k] !== 'string' || !meta[k].trim()) erros.push(`${n}: meta.${k} é obrigatório (texto).`);
  });
  if (meta.sigla === undefined) avisos.push(`${n}: falta meta.sigla (ex.: "TJBA"); a lista do app usa as primeiras letras do nome.`);
  else if (typeof meta.sigla !== 'string' || !/^[A-Za-zÀ-ú0-9ª]{2,8}$/.test(meta.sigla)) erros.push(`${n}: meta.sigla deve ter de 2 a 8 letras ou números, sem espaços (ex.: "TJBA").`);
  if (meta.esfera === undefined) avisos.push(`${n}: falta meta.esfera; o conjunto aparece no grupo "Outros".`);
  else if (!ESFERAS.includes(meta.esfera)) erros.push(`${n}: meta.esfera deve ser um destes: ${ESFERAS.join(', ')}.`);
  if (/\(\d{4}(-\d{4})?\)\s*$/.test(meta.nome || '')) avisos.push(`${n}: meta.nome termina com os anos entre parênteses; o app já mostra a cobertura ao lado do nome.`);
  if (meta.ultimaAlteracao !== undefined) {
    const u = meta.ultimaAlteracao;
    if (!u || typeof u.ato !== 'string' || !u.ato.trim() || typeof u.resumo !== 'string' || !u.resumo.trim()) erros.push(`${n}: meta.ultimaAlteracao precisa de "ato" e "resumo" (texto).`);
    else if (u.vigencia !== undefined && !isoValida(u.vigencia)) erros.push(`${n}: meta.ultimaAlteracao.vigencia deve estar no formato AAAA-MM-DD.`);
  }
  if (!Array.isArray(meta.links) || meta.links.length === 0) {
    erros.push(`${n}: meta.links precisa de ao menos um link para o ato normativo.`);
  } else {
    meta.links.forEach((l, i) => {
      const r = `${n}: meta.links[${i + 1}]`;
      if (!l || typeof l.url !== 'string' || !/^https?:\/\//.test(l.url)) erros.push(`${r}: "url" deve começar com https://`);
      if (!l || typeof l.rotulo !== 'string' || !l.rotulo.trim()) erros.push(`${r}: "rotulo" é obrigatório.`);
      if (l && l.ate !== undefined && !isoValida(l.ate)) erros.push(`${r}: "ate" deve estar no formato AAAA-MM-DD.`);
      if (l && l.desde !== undefined && !isoValida(l.desde)) erros.push(`${r}: "desde" deve estar no formato AAAA-MM-DD.`);
      if (l && l.assunto !== undefined && (typeof l.assunto !== 'string' || !l.assunto.trim())) erros.push(`${r}: "assunto" deve ser um texto curto (ex.: "Calendário de 2026").`);
      if (l && l.datas !== undefined) {
        if (!Array.isArray(l.datas)) erros.push(`${r}: "datas" deve ser uma lista.`);
        else l.datas.forEach((d, j) => {
          const ok = typeof d === 'string' ? isoValida(d) : (d && isoValida(d.de) && isoValida(d.ate));
          if (!ok) erros.push(`${r}: datas[${j + 1}] deve ser "AAAA-MM-DD" ou {"de": "AAAA-MM-DD", "ate": "AAAA-MM-DD"}.`);
        });
      }
    });
  }
  validarAlteracoes(n, dados);
  return true;
}

// Histórico: cada item diz que um ato incluiu ou retirou uma data, a partir da vigência.
// "incluida" precisa estar na lista consolidada; "removida" não pode estar (com o mesmo nome).
function validarAlteracoes(n, dados) {
  const alt = dados.alteracoes;
  if (alt === undefined) return;
  if (!Array.isArray(alt)) { erros.push(`${n}: "alteracoes" deve ser uma lista.`); return; }
  const lista = new Set((dados.feriadosPersonalizados || []).map(l => String(l).slice(0, 10)));
  const atos = new Set(((dados.meta && dados.meta.links) || []).map(l => l.rotulo));
  alt.forEach((a, i) => {
    const r = `${n}: alteracoes[${i + 1}]`;
    const m = a && /^(\d{2})-(\d{2})-(\d{4})$/.exec(a.data);
    if (!m || !dataValida(+m[3], +m[2], +m[1])) { erros.push(`${r}: "data" deve ser uma data existente no formato DD-MM-AAAA.`); return; }
    if (a.tipo !== 'incluida' && a.tipo !== 'removida') erros.push(`${r}: "tipo" deve ser "incluida" ou "removida".`);
    if (typeof a.nome !== 'string' || !a.nome.trim()) erros.push(`${r}: "nome" é obrigatório (o nome da data, como no arquivo).`);
    if (typeof a.ato !== 'string' || !a.ato.trim()) erros.push(`${r}: "ato" é obrigatório (o ato que fez a alteração).`);
    else if (!atos.has(a.ato)) avisos.push(`${r}: o ato "${a.ato}" não está em meta.links; inclua o link do ato.`);
    if (!isoValida(a.vigencia)) erros.push(`${r}: "vigencia" deve estar no formato AAAA-MM-DD.`);
    if (a.tipo === 'incluida' && !lista.has(a.data)) erros.push(`${r}: a data ${a.data} foi incluída, mas não está em "feriadosPersonalizados".`);
    if (a.tipo === 'removida' && (dados.feriadosPersonalizados || []).includes(`${a.data} ${a.nome}`)) erros.push(`${r}: a data ${a.data} foi removida, mas continua em "feriadosPersonalizados".`);
  });
}

/* ---------- principal ---------- */
const manifestAtualTxt = fs.existsSync(MANIFEST) ? fs.readFileSync(MANIFEST, 'utf8') : null;
const manifestAtual = manifestAtualTxt ? lerJSON(manifestAtualTxt, 'manifest.json') : null;
const baseManifestTxt = gitShow(BASE_REF, `${PASTA_REL}/manifest.json`);
const baseManifest = baseManifestTxt ? (() => { try { return JSON.parse(baseManifestTxt); } catch (e) { return null; } })() : null;

const porArquivoBase = new Map(((baseManifest && baseManifest.conjuntos) || []).map(c => [c.arquivo, c]));
const porArquivoAtual = new Map(((manifestAtual && manifestAtual.conjuntos) || []).map(c => [c.arquivo, c]));

const arquivos = fs.readdirSync(PASTA).filter(f => f.endsWith('.json') && f !== 'manifest.json');
const conjuntos = [];
const hoje = hojeBR();

for (const arquivo of arquivos) {
  const dados = lerJSON(fs.readFileSync(path.join(PASTA, arquivo), 'utf8'), arquivo);
  if (!dados) continue;
  if (!validarConjunto(arquivo, dados)) continue;
  const meta = dados.meta;

  // Data anterior: do manifest base (commit anterior) ou, na falta, do manifest atual.
  const anterior = porArquivoBase.get(arquivo) || porArquivoAtual.get(arquivo);
  let dataAtualizacao = anterior ? anterior.dataAtualizacao : hoje;

  // Compara com a versão anterior do arquivo para decidir se houve mudança.
  const baseArqTxt = gitShow(BASE_REF, `${PASTA_REL}/${arquivo}`);
  if (anterior && baseArqTxt) {
    let baseArq = null;
    try { baseArq = JSON.parse(baseArqTxt); } catch (e) { baseArq = null; }
    // Antes da migração, os dados do índice só existiam no manifest.
    const metaBase = { ...(porArquivoBase.get(arquivo) || {}), ...((baseArq && baseArq.meta) || {}) };
    const metaNova = { ...meta, id: meta.id || arquivo.replace(/\.json$/i, '').toLowerCase() };
    const mudou = !baseArq || assinatura(baseArq.feriadosPersonalizados, metaBase, baseArq.alteracoes) !== assinatura(dados.feriadosPersonalizados, metaNova, dados.alteracoes);
    if (mudou) dataAtualizacao = hoje;
  } else if (!anterior) {
    dataAtualizacao = hoje;
  }
  conjuntos.push(entradaManifest(arquivo, meta, dataAtualizacao, dados));
}

// Ordem: mantém a do manifest atual; conjuntos novos entram no fim, em ordem alfabética.
const ordem = ((manifestAtual && manifestAtual.conjuntos) || []).map(c => c.arquivo);
conjuntos.sort((a, b) => {
  const ia = ordem.indexOf(a.arquivo), ib = ordem.indexOf(b.arquivo);
  if (ia >= 0 && ib >= 0) return ia - ib;
  if (ia >= 0) return -1;
  if (ib >= 0) return 1;
  return a.arquivo.localeCompare(b.arquivo);
});

avisos.forEach(a => console.log(`aviso: ${a}`));
if (erros.length) {
  erros.forEach(e => console.error(`erro: ${e}`));
  console.error(`\n${erros.length} erro(s). O manifest.json NÃO foi alterado.`);
  process.exit(1);
}

const novo = JSON.stringify({ versao: '2.0', conjuntos }, null, 2) + '\n';
if (VERIFICAR) {
  console.log(`ok: ${conjuntos.length} conjunto(s) válidos.`);
  process.exit(0);
}
if (novo === manifestAtualTxt) {
  console.log('manifest.json já está atualizado.');
} else {
  fs.writeFileSync(MANIFEST, novo);
  console.log(`manifest.json gerado com ${conjuntos.length} conjunto(s).`);
}
