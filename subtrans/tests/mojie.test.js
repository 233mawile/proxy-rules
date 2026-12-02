import { describe, expect, it } from "vitest";
import { DEFAULT_DNS_CONFIG } from "../common.js";
import process, { AUTO, GPT_AUTO, NO_HK_AUTO } from "../mojie.js";

const base = () => ({
  proxies: [
    { name: "剩余流量：54 GB", type: "ss" },
    { name: "香港-优化", type: "ss" },
    { name: "香港HK-HY2", type: "hysteria2" },
    { name: "新加坡-优化-GPT", type: "ss" },
    { name: "美国LA-优化-GPT", type: "ss" },
    { name: "日本-优化", type: "ss" },
  ],
  "proxy-groups": [
    { name: "节点选择", type: "select", proxies: ["自动选择", "香港-优化"] },
    { name: "ChatGPT", type: "select", proxies: ["节点选择", "新加坡-优化-GPT"] },
    { name: "Gemini", type: "select", proxies: ["节点选择"] },
  ],
  "rule-providers": {
    old: {
      type: "http",
      behavior: "domain",
      format: "text",
      url: "https://example.com/old.txt",
      path: "./ruleset/old.yaml",
      interval: 86400,
    },
  },
  rules: ["DOMAIN-SUFFIX,gemini.google.com,Gemini", "MATCH,节点选择"],
});

describe("mojie processor", () => {
  it("uses shared rules and DNS while building Auto, NoHK-Auto, and GPT-Auto groups", () => {
    const config = base();
    const result = process(config);
    const validProxies = [
      "香港-优化",
      "香港HK-HY2",
      "新加坡-优化-GPT",
      "美国LA-优化-GPT",
      "日本-优化",
    ];

    expect(result).toMatchObject({
      proxies: config.proxies,
      "unified-delay": true,
      dns: DEFAULT_DNS_CONFIG,
      "proxy-groups": [
        {
          name: "Proxy",
          type: "select",
          proxies: [AUTO, ...validProxies],
          "default-selected": AUTO,
        },
        {
          name: "AI",
          type: "select",
          proxies: [
            GPT_AUTO,
            NO_HK_AUTO,
            "新加坡-优化-GPT",
            "美国LA-优化-GPT",
            "日本-优化",
          ],
          "default-selected": GPT_AUTO,
        },
        {
          name: "RC",
          type: "select",
          proxies: [AUTO, "Proxy", ...validProxies],
          "default-selected": "Proxy",
        },
        {
          name: "CN",
          type: "select",
          proxies: [AUTO, "DIRECT", "Proxy", ...validProxies],
          "default-selected": "DIRECT",
        },
        {
          name: "Others",
          type: "select",
          proxies: [AUTO, "DIRECT", "Proxy", ...validProxies],
          "default-selected": "DIRECT",
        },
        {
          name: AUTO,
          type: "url-test",
          proxies: validProxies,
        },
        {
          name: NO_HK_AUTO,
          type: "url-test",
          proxies: ["新加坡-优化-GPT", "美国LA-优化-GPT", "日本-优化"],
        },
        {
          name: GPT_AUTO,
          type: "url-test",
          proxies: ["新加坡-优化-GPT", "美国LA-优化-GPT"],
        },
      ],
    });
    expect(result["rule-providers"].old).toEqual(config["rule-providers"].old);
    expect(result["rule-providers"].AiDomain).toBeDefined();
    expect(result["rule-providers"].google).toBeDefined();
    expect(result.rules[0]).toBe("RULE-SET,AiDomain,AI");
    expect(result.rules).toContain("RULE-SET,google,Proxy");
  });

  it("builds APAC relay url-test group 代理小鸡🐤 and prioritizes it in AI group when sg vars are provided", () => {
    const config = base();
    const result = process(config, {
      vars: {
        sg_host: "34.2.140.19",
        sg_port: "443",
        sg_pass: "secret==",
      },
    });

    const expectedRelayNames = [
      "代理小鸡🐤-香港-优化",
      "代理小鸡🐤-香港HK-HY2",
      "代理小鸡🐤-新加坡-优化-GPT",
      "代理小鸡🐤-日本-优化",
    ];

    expect(result.proxies.slice(0, 4)).toEqual([
      {
        name: "代理小鸡🐤-香港-优化",
        type: "ss",
        server: "34.2.140.19",
        port: 443,
        cipher: "2022-blake3-aes-128-gcm",
        password: "secret==",
        udp: true,
        "dialer-proxy": "香港-优化",
      },
      {
        name: "代理小鸡🐤-香港HK-HY2",
        type: "ss",
        server: "34.2.140.19",
        port: 443,
        cipher: "2022-blake3-aes-128-gcm",
        password: "secret==",
        udp: true,
        "dialer-proxy": "香港HK-HY2",
      },
      {
        name: "代理小鸡🐤-新加坡-优化-GPT",
        type: "ss",
        server: "34.2.140.19",
        port: 443,
        cipher: "2022-blake3-aes-128-gcm",
        password: "secret==",
        udp: true,
        "dialer-proxy": "新加坡-优化-GPT",
      },
      {
        name: "代理小鸡🐤-日本-优化",
        type: "ss",
        server: "34.2.140.19",
        port: 443,
        cipher: "2022-blake3-aes-128-gcm",
        password: "secret==",
        udp: true,
        "dialer-proxy": "日本-优化",
      },
    ]);

    const relayGroup = result["proxy-groups"].find(
      (g) => g.name === "代理小鸡🐤",
    );
    expect(relayGroup).toMatchObject({
      name: "代理小鸡🐤",
      type: "url-test",
      proxies: expectedRelayNames,
    });

    const aiGroup = result["proxy-groups"].find((g) => g.name === "AI");
    expect(aiGroup).toEqual({
      name: "AI",
      type: "select",
      proxies: [
        "代理小鸡🐤",
        GPT_AUTO,
        NO_HK_AUTO,
        "新加坡-优化-GPT",
        "美国LA-优化-GPT",
        "日本-优化",
      ],
      "default-selected": "代理小鸡🐤",
    });

    const autoGroup = result["proxy-groups"].find((g) => g.name === AUTO);
    expect(autoGroup.proxies).not.toContain("代理小鸡🐤");
    expect(autoGroup.proxies).not.toContain("代理小鸡🐤-香港-优化");
  });

  it("returns the original config when all proxies are filtered out", () => {
    const config = {
      ...base(),
      proxies: [{ name: "剩余流量：54 GB", type: "ss" }],
    };

    expect(process(config)).toBe(config);
  });
});
