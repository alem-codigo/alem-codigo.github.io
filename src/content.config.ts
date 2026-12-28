import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { NOMES_ICONES_EIXO } from './lib/eixos';
import {
  codigoMentoria,
  conteudoEixo,
  cronograma,
  detalhesMentor,
  grupoOpcionalComMarcacoes,
  idTurmaClassroom,
  listaDeTextos,
  live,
  opcional,
  referenciaNumerada,
  referenciaDoPainel,
  resultadoTurma,
  slugDoCodigo,
  texto,
  urlHttps,
  validarCodigo,
  validarCronograma,
} from './lib/schemas';

/** ID da entrada = nome do arquivo (é o slug usado nas URLs e nas referências). */
const eixos = defineCollection({
  // Arquivo `3-conteudo-pratico.yaml` → id `conteudo-pratico` (o número só ordena a lista do painel).
  loader: glob({
    pattern: '**/*.{yaml,yml}',
    base: './src/content/eixos',
    generateId: ({ entry }) => entry.replace(/\.ya?ml$/, '').replace(/^\d+-/, ''),
  }),
  schema: ({ image }) => z.object({
    numero: z.number().int().positive(),
    titulo: texto,
    descricao: texto,
    ordem: z.number().int(),
    /** Ícone exibido nos cards de mentoria (lista em src/lib/eixos.ts). */
    icone: z.enum(NOMES_ICONES_EIXO, 'Escolha um dos ícones disponíveis'),
    /** Conteúdo da página do eixo: objetivo, apresentação, competências, cenário, aprendizagem, público e perfil. */
    ...conteudoEixo,
    /** Foto do banner e do cenário prático (opcionais; sem elas, a capa padrão com o ícone). */
    capa: opcional(image()),
    /** Ponto da foto que fica visível na faixa do banner, de 0 (topo) a 100 (base). */
    capaPosicao: z.preprocess((v) => (v === '' || v === null ? undefined : v), z.number().min(0).max(100).default(50)),
    ilustracao: opcional(image()),
  }),
});

/**
 * Selos livres exibidos nos cards ao lado do status (ex.: "Exclusiva para mulheres", "Em parceria").
 * Só o nome: o estilo é único por tema (D-17). ID = nome do arquivo.
 */
const selos = defineCollection({
  loader: glob({ pattern: '**/*.{yaml,yml}', base: './src/content/selos' }),
  schema: z.object({
    nome: texto,
  }),
});

/**
 * Cursos do Cluster de TI (selecionados nas mentorias). ID = nome do arquivo sem o número da frente.
 * `0-todos.yaml` (id `todos`) é a opção "Todos os cursos": o número a põe no topo da lista do painel.
 */
const cursos = defineCollection({
  loader: glob({
    pattern: '**/*.{yaml,yml}',
    base: './src/content/cursos',
    generateId: ({ entry }) => entry.replace(/\.ya?ml$/, '').replace(/^\d+-/, ''),
  }),
  schema: z.object({
    nome: texto,
    sigla: texto,
  }),
});

/** Lives abertas ao público: a home anuncia a próxima (src/lib/live.ts). */
const lives = defineCollection({
  loader: glob({ pattern: '**/*.{yaml,yml}', base: './src/content/lives' }),
  schema: live,
});

const mentores = defineCollection({
  loader: glob({ pattern: '**/*.{yaml,yml}', base: './src/content/mentores' }),
  schema: ({ image }) =>
    z.object({
      nome: texto,
      /** Fixo (equipe do programa) ou convidado: separa as seções da página /mentores. */
      tipo: z.enum(['fixo', 'convidado'], 'Escolha o tipo de mentor: fixo ou convidado'),
      /** Opcional: sem foto, o site mostra um ícone de pessoa. */
      foto: opcional(image()),
      bio: texto.pipe(z.string().max(500, 'bio: até 500 caracteres')),
      cargo: texto,
      empresa: opcional(texto),
      /** Temas de interesse, projetos (com link opcional) e hobbies, na janela de detalhes. */
      ...detalhesMentor,
      // Redes (src/lib/icones.ts → REDES_MENTOR): a página mostra só as preenchidas.
      linkedin: opcional(urlHttps),
      github: opcional(urlHttps),
      youtube: opcional(urlHttps),
      medium: opcional(urlHttps),
      instagram: opcional(urlHttps),
      lattes: opcional(urlHttps),
      site: opcional(urlHttps),
    }),
});

const mentorias = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/mentorias',
    // A URL vem do código (M26-01 → m26-01), independentemente do nome do arquivo.
    generateId: ({ entry, data }) =>
      typeof data.codigo === 'string' ? slugDoCodigo(data.codigo) : entry.replace(/\.md$/, ''),
  }),
  schema: ({ image }) =>
    cronograma
      .extend({
        codigo: codigoMentoria,
        titulo: texto,
        /** Uma ou duas frases: topo da página, menu e Open Graph (que corta textos longos). */
        resumo: texto.pipe(z.string().max(400, 'resumo: até 400 caracteres')),
        /** "Necessidade de mercado atendida": contexto e demanda do mercado (opcional). */
        necessidade: opcional(texto),
        /** Cursos elegíveis; o curso `todos` vale por todos os cursos do Cluster de TI. */
        cursos: z.preprocess(
          (v) => (v === null || v === undefined ? [] : v),
          z.array(referenciaNumerada(reference('cursos'))).min(1, 'Selecione ao menos um curso elegível (ou "Todos")'),
        ),
        prerequisitos: listaDeTextos,
        // O painel grava `arquivo.yaml`; `referenciaDoPainel` reduz ao id da entrada (ver .pages.yml).
        eixos: z.array(referenciaNumerada(reference('eixos'))).min(1, 'Selecione ao menos um eixo'),
        mentores: z.array(referenciaDoPainel(reference('mentores'))).min(1, 'Selecione ao menos um mentor'),
        selos: z.preprocess(
          (v) => (v === null || v === undefined ? [] : v),
          z.array(referenciaDoPainel(reference('selos'))),
        ),
        formUrl: urlHttps,
        classroomCourseId: opcional(idTurmaClassroom),
        parceiro: grupoOpcionalComMarcacoes(
          z.object({
            nome: texto,
            /** Logo para o tema claro (e para os dois, sem `logoEscura`). */
            logo: image(),
            /** Versão para o tema escuro, o padrão do site (Q-11). */
            logoEscura: opcional(image()),
            url: urlHttps,
            /** A empresa autorizou aparecer na página /parcerias/ (D-36). */
            exibirEmParcerias: z.preprocess((v) => v ?? false, z.boolean()),
          }),
        ),
        capa: opcional(image()),
        /** Bloco grande do menu de Mentorias. Se houver mais de uma, vale a primeira da ordem da home. */
        destaque: z.preprocess((v) => v ?? false, z.boolean()),
        /** Inscritos, concluintes, avaliação e depoimentos, preenchidos depois da turma. */
        resultado: resultadoTurma,
      })
      .superRefine(validarCronograma)
      .superRefine(validarCodigo),
});

export const collections = { cursos, eixos, lives, mentores, mentorias, selos };
