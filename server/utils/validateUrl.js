import dns from "node:dns/promises";
import ipaddr from "ipaddr.js";

export const validatePublicUrl = async (value) => {
  let parsedUrl;

  try {
    parsedUrl = new URL(value);
  } catch {
    throw new Error("Please enter a valid URL");
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    throw new Error("Only HTTP and HTTPS URLs are allowed");
  }

  if (parsedUrl.username || parsedUrl.password) {
    throw new Error("URLs containing credentials are not allowed");
  }

  const hostname = parsedUrl.hostname.replace(/^\[|\]$/g, "").toLowerCase();

  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    throw new Error("Private or local URLs are not allowed");
  }

  let addresses;

  try {
    addresses = await dns.lookup(hostname, {
      all: true,
      verbatim: true,
    });
  } catch {
    throw new Error("Unable to resolve the website hostname");
  }

  if (!addresses.length) {
    throw new Error("Website hostname could not be resolved");
  }

  for (const item of addresses) {
    let address;

    try {
      address = ipaddr.process(item.address);
    } catch {
      throw new Error("Invalid IP address");
    }

    if (address.range() !== "unicast") {
      throw new Error("Private or restricted IP addresses are not allowed");
    }
  }

  return parsedUrl.toString();
};
