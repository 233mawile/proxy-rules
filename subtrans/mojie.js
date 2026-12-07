import {
  DEFAULT_DNS_CONFIG,
  buildProxyGroups,
  buildRuleProviders,
  buildRules,
  extractProxyNames,
} from "./common.js";

/**
 * @typedef {import("subtrans/types").ClashConfig} ClashConfig
 * @typedef {import("subtrans/types").ProxyGroup} ProxyGroup
 */

/** Name of the url-test group across all valid proxies. */
export const AUTO = "Auto";

/** Name of the url-test group that never selects Hong Kong nodes. */
export const NO_HK_AUTO = "NoHK-Auto";

/** Name of the url-test group for non-HK GPT-optimized nodes. */
export const GPT_AUTO = "GPT-Auto";

/** Matches Hong Kong node names. */
const HK_PATTERN = /香港|🇭🇰|hong[ -]?kong|\bHK(?=\b|\d)/i;

/** Matches GPT-optimized node names. */
const GPT_PATTERN = /gpt/i;

/** Airport info pseudo-nodes that must not join auto-test or routing groups. */
const INFO_NODE_BLACKLIST = ["剩余流量", "套餐到期", "过滤掉"];

/** Matches traffic-info pseudo-nodes kept visible inside the Proxy selector. */
const TRAFFIC_INFO_PATTERN = /剩余流量/;

/**
 * Extracts traffic-info pseudo-node names from the raw proxy list.
 *
 * @param {ClashConfig} config
 * @returns {string[]}
 */
function extractTrafficInfoNames(config) {
  const proxies = Array.isArray(config?.proxies) ? config.proxies : [];
  return proxies
    .filter(
      (proxy) =>
        typeof proxy === "object" &&
        proxy !== null &&
        typeof proxy.name === "string" &&
        TRAFFIC_INFO_PATTERN.test(proxy.name),
    )
    .map((proxy) => proxy.name);
}

/**
 * Builds a url-test group from candidate proxy names.
 *
 * @param {string} name
 * @param {string[]} candidates
 * @returns {ProxyGroup}
 */
function buildAutoGroup(name, candidates) {
  return {
    name,
    type: "url-test",
    proxies: candidates.length > 0 ? candidates : ["REJECT"],
    url: "https://www.gstatic.com/generate_204",
    interval: 300,
    tolerance: 80,
    lazy: true,
  };
}

/** Default name for the optional Shadowsocks relay auto-test group. */
export const DEFAULT_SG_NAME = "代理小鸡🐤";

/** Matches APAC front-proxy candidates (HK, SG, TW, JP) for low-latency SG relay. */
const APAC_PATTERN =
  /香港|🇭🇰|hong[ -]?kong|\bHK(?=\b|\d)|新加坡|🇸🇬|singapore|\bSG(?=\b|\d)|台湾|🇹🇼|taiwan|\bTW(?=\b|\d)|日本|🇯🇵|japan|\bJP(?=\b|\d)/i;

/**
 * Builds per-front-node Shadowsocks relay proxies and a url-test group name
 * from request variables.
 *
 * @param {Record<string, string> | undefined} vars
 * @param {string[]} proxyNames
 * @returns {{ groupName: string; proxies: import("subtrans/types").ShadowsocksProxy[] } | null}
 */
function buildRelayConfig(vars, proxyNames) {
  const server = vars?.sg_host?.trim();
  const password = vars?.sg_pass?.trim();

  if (!server || !password) {
    return null;
  }

  const parsedPort = Number(vars?.sg_port);
  const port =
    Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535
      ? parsedPort
      : 443;
  const cipher = vars?.sg_cipher?.trim() || "2022-blake3-aes-128-gcm";
  const groupName = vars?.sg_name?.trim() || DEFAULT_SG_NAME;

  const apacProxies = proxyNames.filter((name) => APAC_PATTERN.test(name));
  const frontCandidates = apacProxies.length > 0 ? apacProxies : proxyNames;

  const proxies = frontCandidates.map((frontName) => ({
    name: `${groupName}-${frontName}`,
    type: "ss",
    server,
    port,
    cipher,
    password,
    udp: true,
    "dialer-proxy": frontName,
  }));

  return { groupName, proxies };
}

/**
 * Builds Mojie's traffic selectors backed by Auto, NoHK-Auto, and GPT-Auto.
 *
 * @param {string[]} proxyNames
 * @param {{ groupName: string; proxies: import("subtrans/types").ShadowsocksProxy[] } | null} [relayConfig]
 * @param {string[]} [trafficInfoNames]
 * @returns {ProxyGroup[]}
 */
function buildMojieProxyGroups(proxyNames, relayConfig = null, trafficInfoNames = []) {
  const noHkProxies = proxyNames.filter((name) => !HK_PATTERN.test(name));
  const gptProxies = noHkProxies.filter((name) => GPT_PATTERN.test(name));
  const relayGroupName = relayConfig?.groupName ?? null;

  const selectors = buildProxyGroups(proxyNames).map((group) => {
    const manual = group.proxies ?? [];
    if (group.name === "AI") {
      const aiProxies = [
        ...(relayGroupName ? [relayGroupName] : []),
        GPT_AUTO,
        NO_HK_AUTO,
        ...noHkProxies,
      ];
      return {
        ...group,
        proxies: aiProxies,
      };
    }

    if (group.name === "Proxy") {
      return {
        ...group,
        proxies: [AUTO, ...trafficInfoNames, ...manual],
      };
    }

    return {
      ...group,
      proxies: [...manual.slice(0, 2), AUTO, ...manual.slice(2)],
    };
  });

  return [
    ...selectors,
    ...(relayConfig
      ? [
          buildAutoGroup(
            relayConfig.groupName,
            relayConfig.proxies.map((proxy) => proxy.name),
          ),
        ]
      : []),
    buildAutoGroup(AUTO, proxyNames),
    buildAutoGroup(NO_HK_AUTO, noHkProxies),
    buildAutoGroup(GPT_AUTO, gptProxies),
  ];
}

/**
 * Rebuilds Mojie routing with shared rules and DNS, while keeping Mojie's Auto,
 * NoHK-Auto, and GPT-Auto node selection logic.
 *
 * @type {import("subtrans/types").Processor}
 */
export default function process(config, context) {
  const proxyNames = extractProxyNames(config, { blacklist: INFO_NODE_BLACKLIST });

  if (proxyNames.length === 0) {
    return config;
  }

  const relayConfig = buildRelayConfig(context?.vars, proxyNames);
  const trafficInfoNames = extractTrafficInfoNames(config);

  return {
    ...config,
    ...(relayConfig
      ? { proxies: [...relayConfig.proxies, ...(config.proxies ?? [])] }
      : {}),
    "unified-delay": true,
    dns: DEFAULT_DNS_CONFIG,
    "proxy-groups": buildMojieProxyGroups(proxyNames, relayConfig, trafficInfoNames),
    "rule-providers": {
      ...(config["rule-providers"] ?? {}),
      ...buildRuleProviders(),
    },
    rules: buildRules(),
  };
}
