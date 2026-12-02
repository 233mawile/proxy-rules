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

/** Airport info pseudo-nodes that must not join proxy groups. */
const INFO_NODE_BLACKLIST = ["剩余流量", "套餐到期", "过滤掉"];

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

/** Default name for the optional Shadowsocks relay landing node. */
export const DEFAULT_SG_NAME = "SG-Micro-落地";

/**
 * Builds an optional Shadowsocks relay proxy from request variables.
 *
 * @param {Record<string, string> | undefined} vars
 * @returns {import("subtrans/types").ShadowsocksProxy | null}
 */
function buildRelayProxy(vars) {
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

  return {
    name: vars?.sg_name?.trim() || DEFAULT_SG_NAME,
    type: "ss",
    server,
    port,
    cipher: vars?.sg_cipher?.trim() || "2022-blake3-aes-128-gcm",
    password,
    udp: true,
    "dialer-proxy": AUTO,
  };
}

/**
 * Builds Mojie's traffic selectors backed by Auto, NoHK-Auto, and GPT-Auto.
 *
 * @param {string[]} proxyNames
 * @param {string | null} [relayProxyName]
 * @returns {ProxyGroup[]}
 */
function buildMojieProxyGroups(proxyNames, relayProxyName = null) {
  const noHkProxies = proxyNames.filter((name) => !HK_PATTERN.test(name));
  const gptProxies = noHkProxies.filter((name) => GPT_PATTERN.test(name));

  const selectors = buildProxyGroups(proxyNames).map((group) => {
    const manual = group.proxies ?? [];
    if (group.name === "AI") {
      const aiProxies = [
        ...(relayProxyName ? [relayProxyName] : []),
        GPT_AUTO,
        NO_HK_AUTO,
        ...noHkProxies,
      ];
      return {
        ...group,
        proxies: aiProxies,
        "default-selected": relayProxyName ?? GPT_AUTO,
      };
    }

    return {
      ...group,
      proxies: [AUTO, ...manual],
      "default-selected": group.name === "Proxy" ? AUTO : manual[0],
    };
  });

  return [
    ...selectors,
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

  const relayProxy = buildRelayProxy(context?.vars);

  return {
    ...config,
    ...(relayProxy
      ? { proxies: [relayProxy, ...(config.proxies ?? [])] }
      : {}),
    "unified-delay": true,
    dns: DEFAULT_DNS_CONFIG,
    "proxy-groups": buildMojieProxyGroups(proxyNames, relayProxy?.name ?? null),
    "rule-providers": {
      ...(config["rule-providers"] ?? {}),
      ...buildRuleProviders(),
    },
    rules: buildRules(),
  };
}
