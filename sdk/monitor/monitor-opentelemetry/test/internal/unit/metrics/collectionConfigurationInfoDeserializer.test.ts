// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

import { assert, describe, it } from "vitest";
import { collectionConfigurationInfoDeserializer } from "../../../../src/generated/models/models.js";

/**
 * Regression coverage for the QuickPulse `isSubscribed` / `publish` happy-path
 * crash described at
 * https://github.com/Azure/azure-sdk-for-js/issues/37632 (same pattern, different SDK).
 *
 * The Live Metrics (QuickPulse) service returns HTTP 200 with an empty
 * response body whenever no portal session is actively subscribed for the
 * given instrumentation key (i.e. `x-ms-qps-subscribed: false`). The HTTP
 * runtime then deserializes the empty body to `undefined` and hands it to
 * `collectionConfigurationInfoDeserializer`. Without a null guard, every
 * ping cycle would crash with
 * `TypeError: Cannot read properties of undefined (reading 'ETag')`,
 * which `QuickpulseSender.isSubscribed` swallows as
 * `diag.info("Failed to ping Quickpulse service", ...)` — silently breaking
 * Live Metrics until someone enables verbose OTel logging.
 */
describe("collectionConfigurationInfoDeserializer", () => {
  it("returns an empty configuration when the response body is undefined", () => {
    const result = collectionConfigurationInfoDeserializer(undefined);
    assert.deepEqual(result, {
      eTag: "",
      metrics: [],
      documentStreams: [],
      quotaInfo: undefined,
    });
  });

  it("returns an empty configuration when the response body is null", () => {
    const result = collectionConfigurationInfoDeserializer(null);
    assert.deepEqual(result, {
      eTag: "",
      metrics: [],
      documentStreams: [],
      quotaInfo: undefined,
    });
  });

  it("returns an empty configuration when the response body is an empty object", () => {
    const result = collectionConfigurationInfoDeserializer({});
    assert.deepEqual(result, {
      eTag: "",
      metrics: [],
      documentStreams: [],
      quotaInfo: undefined,
    });
  });

  it("preserves ETag and arrays when the body is populated", () => {
    const result = collectionConfigurationInfoDeserializer({
      ETag: "abc123",
      Metrics: [],
      DocumentStreams: [],
    });
    assert.equal(result.eTag, "abc123");
    assert.deepEqual(result.metrics, []);
    assert.deepEqual(result.documentStreams, []);
    assert.equal(result.quotaInfo, undefined);
  });
});
