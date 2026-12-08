// ============================================================================
// DR. T — CMC MARKET INTELLIGENCE MCP SERVER
// Exposes typed CoinMarketCap market-data & AI analysis tools via MCP JSON-RPC 2.0
// Protocol versions: 2025-11-25, 2024-11-05
// ============================================================================

import { GoogleGenAI } from '@google/genai';
import { CmcMcpToolSchema } from '../../types/cmcTypes';
import { CmcClient, CmcClientError } from './cmcClient';
import { runCmcMarketAgentQuery } from './cmcAgentService';

export const CMC_MCP_SUPPORTED_VERSIONS = ['2025-11-25', '2024-11-05'];
export const CMC_MCP_DEFAULT_VERSION = '2025-11-25';

export const CMC_MCP_TOOLS: CmcMcpToolSchema[] = [
  {
    name: 'cmc_get_global_metrics',
    description:
      'Retrieve latest global cryptocurrency market cap, 24h trading volume, BTC/ETH dominance, and active asset/exchange counts from CoinMarketCap Pro API v1.',
    inputSchema: {
      type: 'object',
      properties: {
        convert: {
          type: 'string',
          description: 'Target fiat/crypto quote currency (USD, EUR, GBP, JPY, BTC, ETH). Defaults to USD.',
        },
      },
    },
  },
  {
    name: 'cmc_get_listings',
    description:
      'Retrieve latest ranked cryptocurrency market listings with spot price, 1h/24h/7d percentage changes, 24h volume, and market cap.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: {
          type: 'number',
          description: 'Number of assets to fetch (1 to 100, default 20).',
        },
        convert: {
          type: 'string',
          description: 'Target quote currency (USD, EUR, GBP, JPY, BTC, ETH).',
        },
        sort: {
          type: 'string',
          enum: ['market_cap', 'volume_24h', 'percent_change_24h'],
          description: 'Ranking sort criterion.',
        },
      },
    },
  },
  {
    name: 'cmc_get_quotes',
    description:
      'Retrieve latest real-time market quotes for one or more cryptocurrency ticker symbols (e.g. "BTC,ETH,SOL") or slugs.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: {
          type: 'string',
          description: 'Comma-separated ticker symbols (e.g. "BTC,ETH").',
        },
        slug: {
          type: 'string',
          description: 'Comma-separated CoinMarketCap slugs (e.g. "bitcoin,ethereum").',
        },
        convert: {
          type: 'string',
          description: 'Target quote currency (default USD).',
        },
      },
    },
  },
  {
    name: 'cmc_get_asset_info',
    description:
      'Retrieve official CoinMarketCap project metadata (description, category, launch date, website, technical docs, explorer URLs, tags) for a symbol or slug.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: {
          type: 'string',
          description: 'Comma-separated ticker symbol(s) such as "BTC" or "ETH".',
        },
        slug: {
          type: 'string',
          description: 'Comma-separated CoinMarketCap slug(s) such as "bitcoin".',
        },
      },
    },
  },
  {
    name: 'cmc_analyze_market_query',
    description:
      'Execute the 6-stage Dr. T CMC Market Intelligence Agent pipeline: intent recognition, real CMC API tool execution, schema validation, Gemini analysis, and separated observed-facts vs interpretation response.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Natural-language cryptocurrency market analysis question (e.g. "Compare BTC vs ETH 24h momentum").',
        },
        convert: {
          type: 'string',
          description: 'Target quote currency (default USD).',
        },
        focusSymbols: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional explicit ticker symbols to anchor the query.',
        },
      },
      required: ['query'],
    },
  },
];

export async function executeCmcMcpTool(params: {
  name: string;
  args: Record<string, any>;
  cmcClient: CmcClient;
  geminiClient: GoogleGenAI | null;
}): Promise<unknown> {
  const { name, args, cmcClient, geminiClient } = params;

  switch (name) {
    case 'cmc_get_global_metrics':
      return cmcClient.getGlobalMetrics({
        convert: typeof args.convert === 'string' ? args.convert : 'USD',
      });

    case 'cmc_get_listings':
      return cmcClient.getListingsLatest({
        limit: typeof args.limit === 'number' ? args.limit : 20,
        convert: typeof args.convert === 'string' ? args.convert : 'USD',
        sort:
          args.sort === 'volume_24h' || args.sort === 'percent_change_24h'
            ? args.sort
            : 'market_cap',
      });

    case 'cmc_get_quotes':
      return cmcClient.getQuotesLatest({
        symbol: typeof args.symbol === 'string' ? args.symbol : undefined,
        slug: typeof args.slug === 'string' ? args.slug : undefined,
        convert: typeof args.convert === 'string' ? args.convert : 'USD',
      });

    case 'cmc_get_asset_info':
      return cmcClient.getAssetInfo({
        symbol: typeof args.symbol === 'string' ? args.symbol : undefined,
        slug: typeof args.slug === 'string' ? args.slug : undefined,
      });

    case 'cmc_analyze_market_query':
      if (!args || typeof args.query !== 'string' || !args.query.trim()) {
        throw new CmcClientError({
          statusCode: 400,
          code: 'CMC_INVALID_INPUT',
          message: 'Invalid params: "query" must be a non-empty string.',
        });
      }
      return runCmcMarketAgentQuery({
        query: args.query,
        convert: typeof args.convert === 'string' ? args.convert : 'USD',
        focusSymbols: Array.isArray(args.focusSymbols)
          ? args.focusSymbols.map(String)
          : undefined,
        cmcClient,
        geminiClient,
      });

    default:
      throw new CmcClientError({
        statusCode: 404,
        code: 'CMC_INVALID_INPUT',
        message: `Unknown CMC MCP tool "${name}".`,
      });
  }
}
