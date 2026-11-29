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

/**
 * Builds Mojie's traffic selectors backed by Auto, NoHK-Auto, and GPT-Auto.
 *
 * @param {string[]} proxyNames
 * @returns {ProxyGroup[]}
 */
function buildMojieProxyGroups(proxyNames) {
  const noHkProxies = proxyNames.filter((name) => !HK_PATTERN.test(name));
  const gptProxies = noHkProxies.filter((name) => GPT_PATTERN.test(name));

  const selectors = buildProxyGroups(proxyNames).map((group) => {
    const manual = group.proxies ?? [];
    if (group.name === "AI") {
      return {
        ...group,
        proxies: [GPT_AUTO, NO_HK_AUTO, ...manual],
        "default-selected": GPT_AUTO,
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
export default function process(config) {
  const proxyNames = extractProxyNames(config, { blacklist: INFO_NODE_BLACKLIST });

  if (proxyNames.length === 0) {
    return config;
  }

  return {
    ...config,
    "unified-delay": true,
    dns: DEFAULT_DNS_CONFIG,
    "proxy-groups": buildMojieProxyGroups(proxyNames),
    "rule-providers": {
      ...(config["rule-providers"] ?? {}),
      ...buildRuleProviders(),
    },
    rules: buildRules(),
  };
}
