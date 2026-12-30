"use strict";
var xhsExtBackground = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // extension/src/background/index.ts
  var index_exports = {};
  __export(index_exports, {
    step: () => step
  });

  // node_modules/zod/v3/external.js
  var external_exports = {};
  __export(external_exports, {
    BRAND: () => BRAND,
    DIRTY: () => DIRTY,
    EMPTY_PATH: () => EMPTY_PATH,
    INVALID: () => INVALID,
    NEVER: () => NEVER,
    OK: () => OK,
    ParseStatus: () => ParseStatus,
    Schema: () => ZodType,
    ZodAny: () => ZodAny,
    ZodArray: () => ZodArray,
    ZodBigInt: () => ZodBigInt,
    ZodBoolean: () => ZodBoolean,
    ZodBranded: () => ZodBranded,
    ZodCatch: () => ZodCatch,
    ZodDate: () => ZodDate,
    ZodDefault: () => ZodDefault,
    ZodDiscriminatedUnion: () => ZodDiscriminatedUnion,
    ZodEffects: () => ZodEffects,
    ZodEnum: () => ZodEnum,
    ZodError: () => ZodError,
    ZodFirstPartyTypeKind: () => ZodFirstPartyTypeKind,
    ZodFunction: () => ZodFunction,
    ZodIntersection: () => ZodIntersection,
    ZodIssueCode: () => ZodIssueCode,
    ZodLazy: () => ZodLazy,
    ZodLiteral: () => ZodLiteral,
    ZodMap: () => ZodMap,
    ZodNaN: () => ZodNaN,
    ZodNativeEnum: () => ZodNativeEnum,
    ZodNever: () => ZodNever,
    ZodNull: () => ZodNull,
    ZodNullable: () => ZodNullable,
    ZodNumber: () => ZodNumber,
    ZodObject: () => ZodObject,
    ZodOptional: () => ZodOptional,
    ZodParsedType: () => ZodParsedType,
    ZodPipeline: () => ZodPipeline,
    ZodPromise: () => ZodPromise,
    ZodReadonly: () => ZodReadonly,
    ZodRecord: () => ZodRecord,
    ZodSchema: () => ZodType,
    ZodSet: () => ZodSet,
    ZodString: () => ZodString,
    ZodSymbol: () => ZodSymbol,
    ZodTransformer: () => ZodEffects,
    ZodTuple: () => ZodTuple,
    ZodType: () => ZodType,
    ZodUndefined: () => ZodUndefined,
    ZodUnion: () => ZodUnion,
    ZodUnknown: () => ZodUnknown,
    ZodVoid: () => ZodVoid,
    addIssueToContext: () => addIssueToContext,
    any: () => anyType,
    array: () => arrayType,
    bigint: () => bigIntType,
    boolean: () => booleanType,
    coerce: () => coerce,
    custom: () => custom,
    date: () => dateType,
    datetimeRegex: () => datetimeRegex,
    defaultErrorMap: () => en_default,
    discriminatedUnion: () => discriminatedUnionType,
    effect: () => effectsType,
    enum: () => enumType,
    function: () => functionType,
    getErrorMap: () => getErrorMap,
    getParsedType: () => getParsedType,
    instanceof: () => instanceOfType,
    intersection: () => intersectionType,
    isAborted: () => isAborted,
    isAsync: () => isAsync,
    isDirty: () => isDirty,
    isValid: () => isValid,
    late: () => late,
    lazy: () => lazyType,
    literal: () => literalType,
    makeIssue: () => makeIssue,
    map: () => mapType,
    nan: () => nanType,
    nativeEnum: () => nativeEnumType,
    never: () => neverType,
    null: () => nullType,
    nullable: () => nullableType,
    number: () => numberType,
    object: () => objectType,
    objectUtil: () => objectUtil,
    oboolean: () => oboolean,
    onumber: () => onumber,
    optional: () => optionalType,
    ostring: () => ostring,
    pipeline: () => pipelineType,
    preprocess: () => preprocessType,
    promise: () => promiseType,
    quotelessJson: () => quotelessJson,
    record: () => recordType,
    set: () => setType,
    setErrorMap: () => setErrorMap,
    strictObject: () => strictObjectType,
    string: () => stringType,
    symbol: () => symbolType,
    transformer: () => effectsType,
    tuple: () => tupleType,
    undefined: () => undefinedType,
    union: () => unionType,
    unknown: () => unknownType,
    util: () => util,
    void: () => voidType
  });

  // node_modules/zod/v3/helpers/util.js
  var util;
  (function(util2) {
    util2.assertEqual = (_) => {
    };
    function assertIs(_arg) {
    }
    util2.assertIs = assertIs;
    function assertNever(_x) {
      throw new Error();
    }
    util2.assertNever = assertNever;
    util2.arrayToEnum = (items) => {
      const obj = {};
      for (const item of items) {
        obj[item] = item;
      }
      return obj;
    };
    util2.getValidEnumValues = (obj) => {
      const validKeys = util2.objectKeys(obj).filter((k) => typeof obj[obj[k]] !== "number");
      const filtered = {};
      for (const k of validKeys) {
        filtered[k] = obj[k];
      }
      return util2.objectValues(filtered);
    };
    util2.objectValues = (obj) => {
      return util2.objectKeys(obj).map(function(e) {
        return obj[e];
      });
    };
    util2.objectKeys = typeof Object.keys === "function" ? (obj) => Object.keys(obj) : (object) => {
      const keys = [];
      for (const key in object) {
        if (Object.prototype.hasOwnProperty.call(object, key)) {
          keys.push(key);
        }
      }
      return keys;
    };
    util2.find = (arr, checker) => {
      for (const item of arr) {
        if (checker(item))
          return item;
      }
      return void 0;
    };
    util2.isInteger = typeof Number.isInteger === "function" ? (val) => Number.isInteger(val) : (val) => typeof val === "number" && Number.isFinite(val) && Math.floor(val) === val;
    function joinValues(array, separator = " | ") {
      return array.map((val) => typeof val === "string" ? `'${val}'` : val).join(separator);
    }
    util2.joinValues = joinValues;
    util2.jsonStringifyReplacer = (_, value) => {
      if (typeof value === "bigint") {
        return value.toString();
      }
      return value;
    };
  })(util || (util = {}));
  var objectUtil;
  (function(objectUtil2) {
    objectUtil2.mergeShapes = (first, second) => {
      return {
        ...first,
        ...second
        // second overwrites first
      };
    };
  })(objectUtil || (objectUtil = {}));
  var ZodParsedType = util.arrayToEnum([
    "string",
    "nan",
    "number",
    "integer",
    "float",
    "boolean",
    "date",
    "bigint",
    "symbol",
    "function",
    "undefined",
    "null",
    "array",
    "object",
    "unknown",
    "promise",
    "void",
    "never",
    "map",
    "set"
  ]);
  var getParsedType = (data) => {
    const t = typeof data;
    switch (t) {
      case "undefined":
        return ZodParsedType.undefined;
      case "string":
        return ZodParsedType.string;
      case "number":
        return Number.isNaN(data) ? ZodParsedType.nan : ZodParsedType.number;
      case "boolean":
        return ZodParsedType.boolean;
      case "function":
        return ZodParsedType.function;
      case "bigint":
        return ZodParsedType.bigint;
      case "symbol":
        return ZodParsedType.symbol;
      case "object":
        if (Array.isArray(data)) {
          return ZodParsedType.array;
        }
        if (data === null) {
          return ZodParsedType.null;
        }
        if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") {
          return ZodParsedType.promise;
        }
        if (typeof Map !== "undefined" && data instanceof Map) {
          return ZodParsedType.map;
        }
        if (typeof Set !== "undefined" && data instanceof Set) {
          return ZodParsedType.set;
        }
        if (typeof Date !== "undefined" && data instanceof Date) {
          return ZodParsedType.date;
        }
        return ZodParsedType.object;
      default:
        return ZodParsedType.unknown;
    }
  };

  // node_modules/zod/v3/ZodError.js
  var ZodIssueCode = util.arrayToEnum([
    "invalid_type",
    "invalid_literal",
    "custom",
    "invalid_union",
    "invalid_union_discriminator",
    "invalid_enum_value",
    "unrecognized_keys",
    "invalid_arguments",
    "invalid_return_type",
    "invalid_date",
    "invalid_string",
    "too_small",
    "too_big",
    "invalid_intersection_types",
    "not_multiple_of",
    "not_finite"
  ]);
  var quotelessJson = (obj) => {
    const json = JSON.stringify(obj, null, 2);
    return json.replace(/"([^"]+)":/g, "$1:");
  };
  var ZodError = class _ZodError extends Error {
    get errors() {
      return this.issues;
    }
    constructor(issues) {
      super();
      this.issues = [];
      this.addIssue = (sub) => {
        this.issues = [...this.issues, sub];
      };
      this.addIssues = (subs = []) => {
        this.issues = [...this.issues, ...subs];
      };
      const actualProto = new.target.prototype;
      if (Object.setPrototypeOf) {
        Object.setPrototypeOf(this, actualProto);
      } else {
        this.__proto__ = actualProto;
      }
      this.name = "ZodError";
      this.issues = issues;
    }
    format(_mapper) {
      const mapper = _mapper || function(issue) {
        return issue.message;
      };
      const fieldErrors = { _errors: [] };
      const processError = (error) => {
        for (const issue of error.issues) {
          if (issue.code === "invalid_union") {
            issue.unionErrors.map(processError);
          } else if (issue.code === "invalid_return_type") {
            processError(issue.returnTypeError);
          } else if (issue.code === "invalid_arguments") {
            processError(issue.argumentsError);
          } else if (issue.path.length === 0) {
            fieldErrors._errors.push(mapper(issue));
          } else {
            let curr = fieldErrors;
            let i = 0;
            while (i < issue.path.length) {
              const el = issue.path[i];
              const terminal = i === issue.path.length - 1;
              if (!terminal) {
                curr[el] = curr[el] || { _errors: [] };
              } else {
                curr[el] = curr[el] || { _errors: [] };
                curr[el]._errors.push(mapper(issue));
              }
              curr = curr[el];
              i++;
            }
          }
        }
      };
      processError(this);
      return fieldErrors;
    }
    static assert(value) {
      if (!(value instanceof _ZodError)) {
        throw new Error(`Not a ZodError: ${value}`);
      }
    }
    toString() {
      return this.message;
    }
    get message() {
      return JSON.stringify(this.issues, util.jsonStringifyReplacer, 2);
    }
    get isEmpty() {
      return this.issues.length === 0;
    }
    flatten(mapper = (issue) => issue.message) {
      const fieldErrors = {};
      const formErrors = [];
      for (const sub of this.issues) {
        if (sub.path.length > 0) {
          const firstEl = sub.path[0];
          fieldErrors[firstEl] = fieldErrors[firstEl] || [];
          fieldErrors[firstEl].push(mapper(sub));
        } else {
          formErrors.push(mapper(sub));
        }
      }
      return { formErrors, fieldErrors };
    }
    get formErrors() {
      return this.flatten();
    }
  };
  ZodError.create = (issues) => {
    const error = new ZodError(issues);
    return error;
  };

  // node_modules/zod/v3/locales/en.js
  var errorMap = (issue, _ctx) => {
    let message;
    switch (issue.code) {
      case ZodIssueCode.invalid_type:
        if (issue.received === ZodParsedType.undefined) {
          message = "Required";
        } else {
          message = `Expected ${issue.expected}, received ${issue.received}`;
        }
        break;
      case ZodIssueCode.invalid_literal:
        message = `Invalid literal value, expected ${JSON.stringify(issue.expected, util.jsonStringifyReplacer)}`;
        break;
      case ZodIssueCode.unrecognized_keys:
        message = `Unrecognized key(s) in object: ${util.joinValues(issue.keys, ", ")}`;
        break;
      case ZodIssueCode.invalid_union:
        message = `Invalid input`;
        break;
      case ZodIssueCode.invalid_union_discriminator:
        message = `Invalid discriminator value. Expected ${util.joinValues(issue.options)}`;
        break;
      case ZodIssueCode.invalid_enum_value:
        message = `Invalid enum value. Expected ${util.joinValues(issue.options)}, received '${issue.received}'`;
        break;
      case ZodIssueCode.invalid_arguments:
        message = `Invalid function arguments`;
        break;
      case ZodIssueCode.invalid_return_type:
        message = `Invalid function return type`;
        break;
      case ZodIssueCode.invalid_date:
        message = `Invalid date`;
        break;
      case ZodIssueCode.invalid_string:
        if (typeof issue.validation === "object") {
          if ("includes" in issue.validation) {
            message = `Invalid input: must include "${issue.validation.includes}"`;
            if (typeof issue.validation.position === "number") {
              message = `${message} at one or more positions greater than or equal to ${issue.validation.position}`;
            }
          } else if ("startsWith" in issue.validation) {
            message = `Invalid input: must start with "${issue.validation.startsWith}"`;
          } else if ("endsWith" in issue.validation) {
            message = `Invalid input: must end with "${issue.validation.endsWith}"`;
          } else {
            util.assertNever(issue.validation);
          }
        } else if (issue.validation !== "regex") {
          message = `Invalid ${issue.validation}`;
        } else {
          message = "Invalid";
        }
        break;
      case ZodIssueCode.too_small:
        if (issue.type === "array")
          message = `Array must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `more than`} ${issue.minimum} element(s)`;
        else if (issue.type === "string")
          message = `String must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `over`} ${issue.minimum} character(s)`;
        else if (issue.type === "number")
          message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
        else if (issue.type === "bigint")
          message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
        else if (issue.type === "date")
          message = `Date must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${new Date(Number(issue.minimum))}`;
        else
          message = "Invalid input";
        break;
      case ZodIssueCode.too_big:
        if (issue.type === "array")
          message = `Array must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `less than`} ${issue.maximum} element(s)`;
        else if (issue.type === "string")
          message = `String must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `under`} ${issue.maximum} character(s)`;
        else if (issue.type === "number")
          message = `Number must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
        else if (issue.type === "bigint")
          message = `BigInt must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
        else if (issue.type === "date")
          message = `Date must be ${issue.exact ? `exactly` : issue.inclusive ? `smaller than or equal to` : `smaller than`} ${new Date(Number(issue.maximum))}`;
        else
          message = "Invalid input";
        break;
      case ZodIssueCode.custom:
        message = `Invalid input`;
        break;
      case ZodIssueCode.invalid_intersection_types:
        message = `Intersection results could not be merged`;
        break;
      case ZodIssueCode.not_multiple_of:
        message = `Number must be a multiple of ${issue.multipleOf}`;
        break;
      case ZodIssueCode.not_finite:
        message = "Number must be finite";
        break;
      default:
        message = _ctx.defaultError;
        util.assertNever(issue);
    }
    return { message };
  };
  var en_default = errorMap;

  // node_modules/zod/v3/errors.js
  var overrideErrorMap = en_default;
  function setErrorMap(map) {
    overrideErrorMap = map;
  }
  function getErrorMap() {
    return overrideErrorMap;
  }

  // node_modules/zod/v3/helpers/parseUtil.js
  var makeIssue = (params) => {
    const { data, path, errorMaps, issueData } = params;
    const fullPath = [...path, ...issueData.path || []];
    const fullIssue = {
      ...issueData,
      path: fullPath
    };
    if (issueData.message !== void 0) {
      return {
        ...issueData,
        path: fullPath,
        message: issueData.message
      };
    }
    let errorMessage = "";
    const maps = errorMaps.filter((m) => !!m).slice().reverse();
    for (const map of maps) {
      errorMessage = map(fullIssue, { data, defaultError: errorMessage }).message;
    }
    return {
      ...issueData,
      path: fullPath,
      message: errorMessage
    };
  };
  var EMPTY_PATH = [];
  function addIssueToContext(ctx, issueData) {
    const overrideMap = getErrorMap();
    const issue = makeIssue({
      issueData,
      data: ctx.data,
      path: ctx.path,
      errorMaps: [
        ctx.common.contextualErrorMap,
        // contextual error map is first priority
        ctx.schemaErrorMap,
        // then schema-bound map if available
        overrideMap,
        // then global override map
        overrideMap === en_default ? void 0 : en_default
        // then global default map
      ].filter((x) => !!x)
    });
    ctx.common.issues.push(issue);
  }
  var ParseStatus = class _ParseStatus {
    constructor() {
      this.value = "valid";
    }
    dirty() {
      if (this.value === "valid")
        this.value = "dirty";
    }
    abort() {
      if (this.value !== "aborted")
        this.value = "aborted";
    }
    static mergeArray(status, results) {
      const arrayValue = [];
      for (const s of results) {
        if (s.status === "aborted")
          return INVALID;
        if (s.status === "dirty")
          status.dirty();
        arrayValue.push(s.value);
      }
      return { status: status.value, value: arrayValue };
    }
    static async mergeObjectAsync(status, pairs) {
      const syncPairs = [];
      for (const pair of pairs) {
        const key = await pair.key;
        const value = await pair.value;
        syncPairs.push({
          key,
          value
        });
      }
      return _ParseStatus.mergeObjectSync(status, syncPairs);
    }
    static mergeObjectSync(status, pairs) {
      const finalObject = {};
      for (const pair of pairs) {
        const { key, value } = pair;
        if (key.status === "aborted")
          return INVALID;
        if (value.status === "aborted")
          return INVALID;
        if (key.status === "dirty")
          status.dirty();
        if (value.status === "dirty")
          status.dirty();
        if (key.value !== "__proto__" && (typeof value.value !== "undefined" || pair.alwaysSet)) {
          finalObject[key.value] = value.value;
        }
      }
      return { status: status.value, value: finalObject };
    }
  };
  var INVALID = Object.freeze({
    status: "aborted"
  });
  var DIRTY = (value) => ({ status: "dirty", value });
  var OK = (value) => ({ status: "valid", value });
  var isAborted = (x) => x.status === "aborted";
  var isDirty = (x) => x.status === "dirty";
  var isValid = (x) => x.status === "valid";
  var isAsync = (x) => typeof Promise !== "undefined" && x instanceof Promise;

  // node_modules/zod/v3/helpers/errorUtil.js
  var errorUtil;
  (function(errorUtil2) {
    errorUtil2.errToObj = (message) => typeof message === "string" ? { message } : message || {};
    errorUtil2.toString = (message) => typeof message === "string" ? message : message?.message;
  })(errorUtil || (errorUtil = {}));

  // node_modules/zod/v3/types.js
  var ParseInputLazyPath = class {
    constructor(parent, value, path, key) {
      this._cachedPath = [];
      this.parent = parent;
      this.data = value;
      this._path = path;
      this._key = key;
    }
    get path() {
      if (!this._cachedPath.length) {
        if (Array.isArray(this._key)) {
          this._cachedPath.push(...this._path, ...this._key);
        } else {
          this._cachedPath.push(...this._path, this._key);
        }
      }
      return this._cachedPath;
    }
  };
  var handleResult = (ctx, result) => {
    if (isValid(result)) {
      return { success: true, data: result.value };
    } else {
      if (!ctx.common.issues.length) {
        throw new Error("Validation failed but no issues detected.");
      }
      return {
        success: false,
        get error() {
          if (this._error)
            return this._error;
          const error = new ZodError(ctx.common.issues);
          this._error = error;
          return this._error;
        }
      };
    }
  };
  function processCreateParams(params) {
    if (!params)
      return {};
    const { errorMap: errorMap2, invalid_type_error, required_error, description } = params;
    if (errorMap2 && (invalid_type_error || required_error)) {
      throw new Error(`Can't use "invalid_type_error" or "required_error" in conjunction with custom error map.`);
    }
    if (errorMap2)
      return { errorMap: errorMap2, description };
    const customMap = (iss, ctx) => {
      const { message } = params;
      if (iss.code === "invalid_enum_value") {
        return { message: message ?? ctx.defaultError };
      }
      if (typeof ctx.data === "undefined") {
        return { message: message ?? required_error ?? ctx.defaultError };
      }
      if (iss.code !== "invalid_type")
        return { message: ctx.defaultError };
      return { message: message ?? invalid_type_error ?? ctx.defaultError };
    };
    return { errorMap: customMap, description };
  }
  var ZodType = class {
    get description() {
      return this._def.description;
    }
    _getType(input) {
      return getParsedType(input.data);
    }
    _getOrReturnCtx(input, ctx) {
      return ctx || {
        common: input.parent.common,
        data: input.data,
        parsedType: getParsedType(input.data),
        schemaErrorMap: this._def.errorMap,
        path: input.path,
        parent: input.parent
      };
    }
    _processInputParams(input) {
      return {
        status: new ParseStatus(),
        ctx: {
          common: input.parent.common,
          data: input.data,
          parsedType: getParsedType(input.data),
          schemaErrorMap: this._def.errorMap,
          path: input.path,
          parent: input.parent
        }
      };
    }
    _parseSync(input) {
      const result = this._parse(input);
      if (isAsync(result)) {
        throw new Error("Synchronous parse encountered promise.");
      }
      return result;
    }
    _parseAsync(input) {
      const result = this._parse(input);
      return Promise.resolve(result);
    }
    parse(data, params) {
      const result = this.safeParse(data, params);
      if (result.success)
        return result.data;
      throw result.error;
    }
    safeParse(data, params) {
      const ctx = {
        common: {
          issues: [],
          async: params?.async ?? false,
          contextualErrorMap: params?.errorMap
        },
        path: params?.path || [],
        schemaErrorMap: this._def.errorMap,
        parent: null,
        data,
        parsedType: getParsedType(data)
      };
      const result = this._parseSync({ data, path: ctx.path, parent: ctx });
      return handleResult(ctx, result);
    }
    "~validate"(data) {
      const ctx = {
        common: {
          issues: [],
          async: !!this["~standard"].async
        },
        path: [],
        schemaErrorMap: this._def.errorMap,
        parent: null,
        data,
        parsedType: getParsedType(data)
      };
      if (!this["~standard"].async) {
        try {
          const result = this._parseSync({ data, path: [], parent: ctx });
          return isValid(result) ? {
            value: result.value
          } : {
            issues: ctx.common.issues
          };
        } catch (err) {
          if (err?.message?.toLowerCase()?.includes("encountered")) {
            this["~standard"].async = true;
          }
          ctx.common = {
            issues: [],
            async: true
          };
        }
      }
      return this._parseAsync({ data, path: [], parent: ctx }).then((result) => isValid(result) ? {
        value: result.value
      } : {
        issues: ctx.common.issues
      });
    }
    async parseAsync(data, params) {
      const result = await this.safeParseAsync(data, params);
      if (result.success)
        return result.data;
      throw result.error;
    }
    async safeParseAsync(data, params) {
      const ctx = {
        common: {
          issues: [],
          contextualErrorMap: params?.errorMap,
          async: true
        },
        path: params?.path || [],
        schemaErrorMap: this._def.errorMap,
        parent: null,
        data,
        parsedType: getParsedType(data)
      };
      const maybeAsyncResult = this._parse({ data, path: ctx.path, parent: ctx });
      const result = await (isAsync(maybeAsyncResult) ? maybeAsyncResult : Promise.resolve(maybeAsyncResult));
      return handleResult(ctx, result);
    }
    refine(check, message) {
      const getIssueProperties = (val) => {
        if (typeof message === "string" || typeof message === "undefined") {
          return { message };
        } else if (typeof message === "function") {
          return message(val);
        } else {
          return message;
        }
      };
      return this._refinement((val, ctx) => {
        const result = check(val);
        const setError = () => ctx.addIssue({
          code: ZodIssueCode.custom,
          ...getIssueProperties(val)
        });
        if (typeof Promise !== "undefined" && result instanceof Promise) {
          return result.then((data) => {
            if (!data) {
              setError();
              return false;
            } else {
              return true;
            }
          });
        }
        if (!result) {
          setError();
          return false;
        } else {
          return true;
        }
      });
    }
    refinement(check, refinementData) {
      return this._refinement((val, ctx) => {
        if (!check(val)) {
          ctx.addIssue(typeof refinementData === "function" ? refinementData(val, ctx) : refinementData);
          return false;
        } else {
          return true;
        }
      });
    }
    _refinement(refinement) {
      return new ZodEffects({
        schema: this,
        typeName: ZodFirstPartyTypeKind.ZodEffects,
        effect: { type: "refinement", refinement }
      });
    }
    superRefine(refinement) {
      return this._refinement(refinement);
    }
    constructor(def) {
      this.spa = this.safeParseAsync;
      this._def = def;
      this.parse = this.parse.bind(this);
      this.safeParse = this.safeParse.bind(this);
      this.parseAsync = this.parseAsync.bind(this);
      this.safeParseAsync = this.safeParseAsync.bind(this);
      this.spa = this.spa.bind(this);
      this.refine = this.refine.bind(this);
      this.refinement = this.refinement.bind(this);
      this.superRefine = this.superRefine.bind(this);
      this.optional = this.optional.bind(this);
      this.nullable = this.nullable.bind(this);
      this.nullish = this.nullish.bind(this);
      this.array = this.array.bind(this);
      this.promise = this.promise.bind(this);
      this.or = this.or.bind(this);
      this.and = this.and.bind(this);
      this.transform = this.transform.bind(this);
      this.brand = this.brand.bind(this);
      this.default = this.default.bind(this);
      this.catch = this.catch.bind(this);
      this.describe = this.describe.bind(this);
      this.pipe = this.pipe.bind(this);
      this.readonly = this.readonly.bind(this);
      this.isNullable = this.isNullable.bind(this);
      this.isOptional = this.isOptional.bind(this);
      this["~standard"] = {
        version: 1,
        vendor: "zod",
        validate: (data) => this["~validate"](data)
      };
    }
    optional() {
      return ZodOptional.create(this, this._def);
    }
    nullable() {
      return ZodNullable.create(this, this._def);
    }
    nullish() {
      return this.nullable().optional();
    }
    array() {
      return ZodArray.create(this);
    }
    promise() {
      return ZodPromise.create(this, this._def);
    }
    or(option) {
      return ZodUnion.create([this, option], this._def);
    }
    and(incoming) {
      return ZodIntersection.create(this, incoming, this._def);
    }
    transform(transform) {
      return new ZodEffects({
        ...processCreateParams(this._def),
        schema: this,
        typeName: ZodFirstPartyTypeKind.ZodEffects,
        effect: { type: "transform", transform }
      });
    }
    default(def) {
      const defaultValueFunc = typeof def === "function" ? def : () => def;
      return new ZodDefault({
        ...processCreateParams(this._def),
        innerType: this,
        defaultValue: defaultValueFunc,
        typeName: ZodFirstPartyTypeKind.ZodDefault
      });
    }
    brand() {
      return new ZodBranded({
        typeName: ZodFirstPartyTypeKind.ZodBranded,
        type: this,
        ...processCreateParams(this._def)
      });
    }
    catch(def) {
      const catchValueFunc = typeof def === "function" ? def : () => def;
      return new ZodCatch({
        ...processCreateParams(this._def),
        innerType: this,
        catchValue: catchValueFunc,
        typeName: ZodFirstPartyTypeKind.ZodCatch
      });
    }
    describe(description) {
      const This = this.constructor;
      return new This({
        ...this._def,
        description
      });
    }
    pipe(target) {
      return ZodPipeline.create(this, target);
    }
    readonly() {
      return ZodReadonly.create(this);
    }
    isOptional() {
      return this.safeParse(void 0).success;
    }
    isNullable() {
      return this.safeParse(null).success;
    }
  };
  var cuidRegex = /^c[^\s-]{8,}$/i;
  var cuid2Regex = /^[0-9a-z]+$/;
  var ulidRegex = /^[0-9A-HJKMNP-TV-Z]{26}$/i;
  var uuidRegex = /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/i;
  var nanoidRegex = /^[a-z0-9_-]{21}$/i;
  var jwtRegex = /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/;
  var durationRegex = /^[-+]?P(?!$)(?:(?:[-+]?\d+Y)|(?:[-+]?\d+[.,]\d+Y$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:(?:[-+]?\d+W)|(?:[-+]?\d+[.,]\d+W$))?(?:(?:[-+]?\d+D)|(?:[-+]?\d+[.,]\d+D$))?(?:T(?=[\d+-])(?:(?:[-+]?\d+H)|(?:[-+]?\d+[.,]\d+H$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:[-+]?\d+(?:[.,]\d+)?S)?)??$/;
  var emailRegex = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\-]*\.)+[A-Z]{2,}$/i;
  var _emojiRegex = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
  var emojiRegex;
  var ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
  var ipv4CidrRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/(3[0-2]|[12]?[0-9])$/;
  var ipv6Regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
  var ipv6CidrRegex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
  var base64Regex = /^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/;
  var base64urlRegex = /^([0-9a-zA-Z-_]{4})*(([0-9a-zA-Z-_]{2}(==)?)|([0-9a-zA-Z-_]{3}(=)?))?$/;
  var dateRegexSource = `((\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-((0[13578]|1[02])-(0[1-9]|[12]\\d|3[01])|(0[469]|11)-(0[1-9]|[12]\\d|30)|(02)-(0[1-9]|1\\d|2[0-8])))`;
  var dateRegex = new RegExp(`^${dateRegexSource}$`);
  function timeRegexSource(args) {
    let secondsRegexSource = `[0-5]\\d`;
    if (args.precision) {
      secondsRegexSource = `${secondsRegexSource}\\.\\d{${args.precision}}`;
    } else if (args.precision == null) {
      secondsRegexSource = `${secondsRegexSource}(\\.\\d+)?`;
    }
    const secondsQuantifier = args.precision ? "+" : "?";
    return `([01]\\d|2[0-3]):[0-5]\\d(:${secondsRegexSource})${secondsQuantifier}`;
  }
  function timeRegex(args) {
    return new RegExp(`^${timeRegexSource(args)}$`);
  }
  function datetimeRegex(args) {
    let regex = `${dateRegexSource}T${timeRegexSource(args)}`;
    const opts = [];
    opts.push(args.local ? `Z?` : `Z`);
    if (args.offset)
      opts.push(`([+-]\\d{2}:?\\d{2})`);
    regex = `${regex}(${opts.join("|")})`;
    return new RegExp(`^${regex}$`);
  }
  function isValidIP(ip, version) {
    if ((version === "v4" || !version) && ipv4Regex.test(ip)) {
      return true;
    }
    if ((version === "v6" || !version) && ipv6Regex.test(ip)) {
      return true;
    }
    return false;
  }
  function isValidJWT(jwt, alg) {
    if (!jwtRegex.test(jwt))
      return false;
    try {
      const [header] = jwt.split(".");
      if (!header)
        return false;
      const base64 = header.replace(/-/g, "+").replace(/_/g, "/").padEnd(header.length + (4 - header.length % 4) % 4, "=");
      const decoded = JSON.parse(atob(base64));
      if (typeof decoded !== "object" || decoded === null)
        return false;
      if ("typ" in decoded && decoded?.typ !== "JWT")
        return false;
      if (!decoded.alg)
        return false;
      if (alg && decoded.alg !== alg)
        return false;
      return true;
    } catch {
      return false;
    }
  }
  function isValidCidr(ip, version) {
    if ((version === "v4" || !version) && ipv4CidrRegex.test(ip)) {
      return true;
    }
    if ((version === "v6" || !version) && ipv6CidrRegex.test(ip)) {
      return true;
    }
    return false;
  }
  var ZodString = class _ZodString extends ZodType {
    _parse(input) {
      if (this._def.coerce) {
        input.data = String(input.data);
      }
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.string) {
        const ctx2 = this._getOrReturnCtx(input);
        addIssueToContext(ctx2, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.string,
          received: ctx2.parsedType
        });
        return INVALID;
      }
      const status = new ParseStatus();
      let ctx = void 0;
      for (const check of this._def.checks) {
        if (check.kind === "min") {
          if (input.data.length < check.value) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              minimum: check.value,
              type: "string",
              inclusive: true,
              exact: false,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "max") {
          if (input.data.length > check.value) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              maximum: check.value,
              type: "string",
              inclusive: true,
              exact: false,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "length") {
          const tooBig = input.data.length > check.value;
          const tooSmall = input.data.length < check.value;
          if (tooBig || tooSmall) {
            ctx = this._getOrReturnCtx(input, ctx);
            if (tooBig) {
              addIssueToContext(ctx, {
                code: ZodIssueCode.too_big,
                maximum: check.value,
                type: "string",
                inclusive: true,
                exact: true,
                message: check.message
              });
            } else if (tooSmall) {
              addIssueToContext(ctx, {
                code: ZodIssueCode.too_small,
                minimum: check.value,
                type: "string",
                inclusive: true,
                exact: true,
                message: check.message
              });
            }
            status.dirty();
          }
        } else if (check.kind === "email") {
          if (!emailRegex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "email",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "emoji") {
          if (!emojiRegex) {
            emojiRegex = new RegExp(_emojiRegex, "u");
          }
          if (!emojiRegex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "emoji",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "uuid") {
          if (!uuidRegex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "uuid",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "nanoid") {
          if (!nanoidRegex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "nanoid",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "cuid") {
          if (!cuidRegex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "cuid",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "cuid2") {
          if (!cuid2Regex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "cuid2",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "ulid") {
          if (!ulidRegex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "ulid",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "url") {
          try {
            new URL(input.data);
          } catch {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "url",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "regex") {
          check.regex.lastIndex = 0;
          const testResult = check.regex.test(input.data);
          if (!testResult) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "regex",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "trim") {
          input.data = input.data.trim();
        } else if (check.kind === "includes") {
          if (!input.data.includes(check.value, check.position)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.invalid_string,
              validation: { includes: check.value, position: check.position },
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "toLowerCase") {
          input.data = input.data.toLowerCase();
        } else if (check.kind === "toUpperCase") {
          input.data = input.data.toUpperCase();
        } else if (check.kind === "startsWith") {
          if (!input.data.startsWith(check.value)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.invalid_string,
              validation: { startsWith: check.value },
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "endsWith") {
          if (!input.data.endsWith(check.value)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.invalid_string,
              validation: { endsWith: check.value },
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "datetime") {
          const regex = datetimeRegex(check);
          if (!regex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.invalid_string,
              validation: "datetime",
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "date") {
          const regex = dateRegex;
          if (!regex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.invalid_string,
              validation: "date",
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "time") {
          const regex = timeRegex(check);
          if (!regex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.invalid_string,
              validation: "time",
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "duration") {
          if (!durationRegex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "duration",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "ip") {
          if (!isValidIP(input.data, check.version)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "ip",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "jwt") {
          if (!isValidJWT(input.data, check.alg)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "jwt",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "cidr") {
          if (!isValidCidr(input.data, check.version)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "cidr",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "base64") {
          if (!base64Regex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "base64",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "base64url") {
          if (!base64urlRegex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "base64url",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else {
          util.assertNever(check);
        }
      }
      return { status: status.value, value: input.data };
    }
    _regex(regex, validation, message) {
      return this.refinement((data) => regex.test(data), {
        validation,
        code: ZodIssueCode.invalid_string,
        ...errorUtil.errToObj(message)
      });
    }
    _addCheck(check) {
      return new _ZodString({
        ...this._def,
        checks: [...this._def.checks, check]
      });
    }
    email(message) {
      return this._addCheck({ kind: "email", ...errorUtil.errToObj(message) });
    }
    url(message) {
      return this._addCheck({ kind: "url", ...errorUtil.errToObj(message) });
    }
    emoji(message) {
      return this._addCheck({ kind: "emoji", ...errorUtil.errToObj(message) });
    }
    uuid(message) {
      return this._addCheck({ kind: "uuid", ...errorUtil.errToObj(message) });
    }
    nanoid(message) {
      return this._addCheck({ kind: "nanoid", ...errorUtil.errToObj(message) });
    }
    cuid(message) {
      return this._addCheck({ kind: "cuid", ...errorUtil.errToObj(message) });
    }
    cuid2(message) {
      return this._addCheck({ kind: "cuid2", ...errorUtil.errToObj(message) });
    }
    ulid(message) {
      return this._addCheck({ kind: "ulid", ...errorUtil.errToObj(message) });
    }
    base64(message) {
      return this._addCheck({ kind: "base64", ...errorUtil.errToObj(message) });
    }
    base64url(message) {
      return this._addCheck({
        kind: "base64url",
        ...errorUtil.errToObj(message)
      });
    }
    jwt(options) {
      return this._addCheck({ kind: "jwt", ...errorUtil.errToObj(options) });
    }
    ip(options) {
      return this._addCheck({ kind: "ip", ...errorUtil.errToObj(options) });
    }
    cidr(options) {
      return this._addCheck({ kind: "cidr", ...errorUtil.errToObj(options) });
    }
    datetime(options) {
      if (typeof options === "string") {
        return this._addCheck({
          kind: "datetime",
          precision: null,
          offset: false,
          local: false,
          message: options
        });
      }
      return this._addCheck({
        kind: "datetime",
        precision: typeof options?.precision === "undefined" ? null : options?.precision,
        offset: options?.offset ?? false,
        local: options?.local ?? false,
        ...errorUtil.errToObj(options?.message)
      });
    }
    date(message) {
      return this._addCheck({ kind: "date", message });
    }
    time(options) {
      if (typeof options === "string") {
        return this._addCheck({
          kind: "time",
          precision: null,
          message: options
        });
      }
      return this._addCheck({
        kind: "time",
        precision: typeof options?.precision === "undefined" ? null : options?.precision,
        ...errorUtil.errToObj(options?.message)
      });
    }
    duration(message) {
      return this._addCheck({ kind: "duration", ...errorUtil.errToObj(message) });
    }
    regex(regex, message) {
      return this._addCheck({
        kind: "regex",
        regex,
        ...errorUtil.errToObj(message)
      });
    }
    includes(value, options) {
      return this._addCheck({
        kind: "includes",
        value,
        position: options?.position,
        ...errorUtil.errToObj(options?.message)
      });
    }
    startsWith(value, message) {
      return this._addCheck({
        kind: "startsWith",
        value,
        ...errorUtil.errToObj(message)
      });
    }
    endsWith(value, message) {
      return this._addCheck({
        kind: "endsWith",
        value,
        ...errorUtil.errToObj(message)
      });
    }
    min(minLength, message) {
      return this._addCheck({
        kind: "min",
        value: minLength,
        ...errorUtil.errToObj(message)
      });
    }
    max(maxLength, message) {
      return this._addCheck({
        kind: "max",
        value: maxLength,
        ...errorUtil.errToObj(message)
      });
    }
    length(len, message) {
      return this._addCheck({
        kind: "length",
        value: len,
        ...errorUtil.errToObj(message)
      });
    }
    /**
     * Equivalent to `.min(1)`
     */
    nonempty(message) {
      return this.min(1, errorUtil.errToObj(message));
    }
    trim() {
      return new _ZodString({
        ...this._def,
        checks: [...this._def.checks, { kind: "trim" }]
      });
    }
    toLowerCase() {
      return new _ZodString({
        ...this._def,
        checks: [...this._def.checks, { kind: "toLowerCase" }]
      });
    }
    toUpperCase() {
      return new _ZodString({
        ...this._def,
        checks: [...this._def.checks, { kind: "toUpperCase" }]
      });
    }
    get isDatetime() {
      return !!this._def.checks.find((ch) => ch.kind === "datetime");
    }
    get isDate() {
      return !!this._def.checks.find((ch) => ch.kind === "date");
    }
    get isTime() {
      return !!this._def.checks.find((ch) => ch.kind === "time");
    }
    get isDuration() {
      return !!this._def.checks.find((ch) => ch.kind === "duration");
    }
    get isEmail() {
      return !!this._def.checks.find((ch) => ch.kind === "email");
    }
    get isURL() {
      return !!this._def.checks.find((ch) => ch.kind === "url");
    }
    get isEmoji() {
      return !!this._def.checks.find((ch) => ch.kind === "emoji");
    }
    get isUUID() {
      return !!this._def.checks.find((ch) => ch.kind === "uuid");
    }
    get isNANOID() {
      return !!this._def.checks.find((ch) => ch.kind === "nanoid");
    }
    get isCUID() {
      return !!this._def.checks.find((ch) => ch.kind === "cuid");
    }
    get isCUID2() {
      return !!this._def.checks.find((ch) => ch.kind === "cuid2");
    }
    get isULID() {
      return !!this._def.checks.find((ch) => ch.kind === "ulid");
    }
    get isIP() {
      return !!this._def.checks.find((ch) => ch.kind === "ip");
    }
    get isCIDR() {
      return !!this._def.checks.find((ch) => ch.kind === "cidr");
    }
    get isBase64() {
      return !!this._def.checks.find((ch) => ch.kind === "base64");
    }
    get isBase64url() {
      return !!this._def.checks.find((ch) => ch.kind === "base64url");
    }
    get minLength() {
      let min = null;
      for (const ch of this._def.checks) {
        if (ch.kind === "min") {
          if (min === null || ch.value > min)
            min = ch.value;
        }
      }
      return min;
    }
    get maxLength() {
      let max = null;
      for (const ch of this._def.checks) {
        if (ch.kind === "max") {
          if (max === null || ch.value < max)
            max = ch.value;
        }
      }
      return max;
    }
  };
  ZodString.create = (params) => {
    return new ZodString({
      checks: [],
      typeName: ZodFirstPartyTypeKind.ZodString,
      coerce: params?.coerce ?? false,
      ...processCreateParams(params)
    });
  };
  function floatSafeRemainder(val, step2) {
    const valDecCount = (val.toString().split(".")[1] || "").length;
    const stepDecCount = (step2.toString().split(".")[1] || "").length;
    const decCount = valDecCount > stepDecCount ? valDecCount : stepDecCount;
    const valInt = Number.parseInt(val.toFixed(decCount).replace(".", ""));
    const stepInt = Number.parseInt(step2.toFixed(decCount).replace(".", ""));
    return valInt % stepInt / 10 ** decCount;
  }
  var ZodNumber = class _ZodNumber extends ZodType {
    constructor() {
      super(...arguments);
      this.min = this.gte;
      this.max = this.lte;
      this.step = this.multipleOf;
    }
    _parse(input) {
      if (this._def.coerce) {
        input.data = Number(input.data);
      }
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.number) {
        const ctx2 = this._getOrReturnCtx(input);
        addIssueToContext(ctx2, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.number,
          received: ctx2.parsedType
        });
        return INVALID;
      }
      let ctx = void 0;
      const status = new ParseStatus();
      for (const check of this._def.checks) {
        if (check.kind === "int") {
          if (!util.isInteger(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.invalid_type,
              expected: "integer",
              received: "float",
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "min") {
          const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
          if (tooSmall) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              minimum: check.value,
              type: "number",
              inclusive: check.inclusive,
              exact: false,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "max") {
          const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
          if (tooBig) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              maximum: check.value,
              type: "number",
              inclusive: check.inclusive,
              exact: false,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "multipleOf") {
          if (floatSafeRemainder(input.data, check.value) !== 0) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.not_multiple_of,
              multipleOf: check.value,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "finite") {
          if (!Number.isFinite(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.not_finite,
              message: check.message
            });
            status.dirty();
          }
        } else {
          util.assertNever(check);
        }
      }
      return { status: status.value, value: input.data };
    }
    gte(value, message) {
      return this.setLimit("min", value, true, errorUtil.toString(message));
    }
    gt(value, message) {
      return this.setLimit("min", value, false, errorUtil.toString(message));
    }
    lte(value, message) {
      return this.setLimit("max", value, true, errorUtil.toString(message));
    }
    lt(value, message) {
      return this.setLimit("max", value, false, errorUtil.toString(message));
    }
    setLimit(kind, value, inclusive, message) {
      return new _ZodNumber({
        ...this._def,
        checks: [
          ...this._def.checks,
          {
            kind,
            value,
            inclusive,
            message: errorUtil.toString(message)
          }
        ]
      });
    }
    _addCheck(check) {
      return new _ZodNumber({
        ...this._def,
        checks: [...this._def.checks, check]
      });
    }
    int(message) {
      return this._addCheck({
        kind: "int",
        message: errorUtil.toString(message)
      });
    }
    positive(message) {
      return this._addCheck({
        kind: "min",
        value: 0,
        inclusive: false,
        message: errorUtil.toString(message)
      });
    }
    negative(message) {
      return this._addCheck({
        kind: "max",
        value: 0,
        inclusive: false,
        message: errorUtil.toString(message)
      });
    }
    nonpositive(message) {
      return this._addCheck({
        kind: "max",
        value: 0,
        inclusive: true,
        message: errorUtil.toString(message)
      });
    }
    nonnegative(message) {
      return this._addCheck({
        kind: "min",
        value: 0,
        inclusive: true,
        message: errorUtil.toString(message)
      });
    }
    multipleOf(value, message) {
      return this._addCheck({
        kind: "multipleOf",
        value,
        message: errorUtil.toString(message)
      });
    }
    finite(message) {
      return this._addCheck({
        kind: "finite",
        message: errorUtil.toString(message)
      });
    }
    safe(message) {
      return this._addCheck({
        kind: "min",
        inclusive: true,
        value: Number.MIN_SAFE_INTEGER,
        message: errorUtil.toString(message)
      })._addCheck({
        kind: "max",
        inclusive: true,
        value: Number.MAX_SAFE_INTEGER,
        message: errorUtil.toString(message)
      });
    }
    get minValue() {
      let min = null;
      for (const ch of this._def.checks) {
        if (ch.kind === "min") {
          if (min === null || ch.value > min)
            min = ch.value;
        }
      }
      return min;
    }
    get maxValue() {
      let max = null;
      for (const ch of this._def.checks) {
        if (ch.kind === "max") {
          if (max === null || ch.value < max)
            max = ch.value;
        }
      }
      return max;
    }
    get isInt() {
      return !!this._def.checks.find((ch) => ch.kind === "int" || ch.kind === "multipleOf" && util.isInteger(ch.value));
    }
    get isFinite() {
      let max = null;
      let min = null;
      for (const ch of this._def.checks) {
        if (ch.kind === "finite" || ch.kind === "int" || ch.kind === "multipleOf") {
          return true;
        } else if (ch.kind === "min") {
          if (min === null || ch.value > min)
            min = ch.value;
        } else if (ch.kind === "max") {
          if (max === null || ch.value < max)
            max = ch.value;
        }
      }
      return Number.isFinite(min) && Number.isFinite(max);
    }
  };
  ZodNumber.create = (params) => {
    return new ZodNumber({
      checks: [],
      typeName: ZodFirstPartyTypeKind.ZodNumber,
      coerce: params?.coerce || false,
      ...processCreateParams(params)
    });
  };
  var ZodBigInt = class _ZodBigInt extends ZodType {
    constructor() {
      super(...arguments);
      this.min = this.gte;
      this.max = this.lte;
    }
    _parse(input) {
      if (this._def.coerce) {
        try {
          input.data = BigInt(input.data);
        } catch {
          return this._getInvalidInput(input);
        }
      }
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.bigint) {
        return this._getInvalidInput(input);
      }
      let ctx = void 0;
      const status = new ParseStatus();
      for (const check of this._def.checks) {
        if (check.kind === "min") {
          const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
          if (tooSmall) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              type: "bigint",
              minimum: check.value,
              inclusive: check.inclusive,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "max") {
          const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
          if (tooBig) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              type: "bigint",
              maximum: check.value,
              inclusive: check.inclusive,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "multipleOf") {
          if (input.data % check.value !== BigInt(0)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.not_multiple_of,
              multipleOf: check.value,
              message: check.message
            });
            status.dirty();
          }
        } else {
          util.assertNever(check);
        }
      }
      return { status: status.value, value: input.data };
    }
    _getInvalidInput(input) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.bigint,
        received: ctx.parsedType
      });
      return INVALID;
    }
    gte(value, message) {
      return this.setLimit("min", value, true, errorUtil.toString(message));
    }
    gt(value, message) {
      return this.setLimit("min", value, false, errorUtil.toString(message));
    }
    lte(value, message) {
      return this.setLimit("max", value, true, errorUtil.toString(message));
    }
    lt(value, message) {
      return this.setLimit("max", value, false, errorUtil.toString(message));
    }
    setLimit(kind, value, inclusive, message) {
      return new _ZodBigInt({
        ...this._def,
        checks: [
          ...this._def.checks,
          {
            kind,
            value,
            inclusive,
            message: errorUtil.toString(message)
          }
        ]
      });
    }
    _addCheck(check) {
      return new _ZodBigInt({
        ...this._def,
        checks: [...this._def.checks, check]
      });
    }
    positive(message) {
      return this._addCheck({
        kind: "min",
        value: BigInt(0),
        inclusive: false,
        message: errorUtil.toString(message)
      });
    }
    negative(message) {
      return this._addCheck({
        kind: "max",
        value: BigInt(0),
        inclusive: false,
        message: errorUtil.toString(message)
      });
    }
    nonpositive(message) {
      return this._addCheck({
        kind: "max",
        value: BigInt(0),
        inclusive: true,
        message: errorUtil.toString(message)
      });
    }
    nonnegative(message) {
      return this._addCheck({
        kind: "min",
        value: BigInt(0),
        inclusive: true,
        message: errorUtil.toString(message)
      });
    }
    multipleOf(value, message) {
      return this._addCheck({
        kind: "multipleOf",
        value,
        message: errorUtil.toString(message)
      });
    }
    get minValue() {
      let min = null;
      for (const ch of this._def.checks) {
        if (ch.kind === "min") {
          if (min === null || ch.value > min)
            min = ch.value;
        }
      }
      return min;
    }
    get maxValue() {
      let max = null;
      for (const ch of this._def.checks) {
        if (ch.kind === "max") {
          if (max === null || ch.value < max)
            max = ch.value;
        }
      }
      return max;
    }
  };
  ZodBigInt.create = (params) => {
    return new ZodBigInt({
      checks: [],
      typeName: ZodFirstPartyTypeKind.ZodBigInt,
      coerce: params?.coerce ?? false,
      ...processCreateParams(params)
    });
  };
  var ZodBoolean = class extends ZodType {
    _parse(input) {
      if (this._def.coerce) {
        input.data = Boolean(input.data);
      }
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.boolean) {
        const ctx = this._getOrReturnCtx(input);
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.boolean,
          received: ctx.parsedType
        });
        return INVALID;
      }
      return OK(input.data);
    }
  };
  ZodBoolean.create = (params) => {
    return new ZodBoolean({
      typeName: ZodFirstPartyTypeKind.ZodBoolean,
      coerce: params?.coerce || false,
      ...processCreateParams(params)
    });
  };
  var ZodDate = class _ZodDate extends ZodType {
    _parse(input) {
      if (this._def.coerce) {
        input.data = new Date(input.data);
      }
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.date) {
        const ctx2 = this._getOrReturnCtx(input);
        addIssueToContext(ctx2, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.date,
          received: ctx2.parsedType
        });
        return INVALID;
      }
      if (Number.isNaN(input.data.getTime())) {
        const ctx2 = this._getOrReturnCtx(input);
        addIssueToContext(ctx2, {
          code: ZodIssueCode.invalid_date
        });
        return INVALID;
      }
      const status = new ParseStatus();
      let ctx = void 0;
      for (const check of this._def.checks) {
        if (check.kind === "min") {
          if (input.data.getTime() < check.value) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              message: check.message,
              inclusive: true,
              exact: false,
              minimum: check.value,
              type: "date"
            });
            status.dirty();
          }
        } else if (check.kind === "max") {
          if (input.data.getTime() > check.value) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              message: check.message,
              inclusive: true,
              exact: false,
              maximum: check.value,
              type: "date"
            });
            status.dirty();
          }
        } else {
          util.assertNever(check);
        }
      }
      return {
        status: status.value,
        value: new Date(input.data.getTime())
      };
    }
    _addCheck(check) {
      return new _ZodDate({
        ...this._def,
        checks: [...this._def.checks, check]
      });
    }
    min(minDate, message) {
      return this._addCheck({
        kind: "min",
        value: minDate.getTime(),
        message: errorUtil.toString(message)
      });
    }
    max(maxDate, message) {
      return this._addCheck({
        kind: "max",
        value: maxDate.getTime(),
        message: errorUtil.toString(message)
      });
    }
    get minDate() {
      let min = null;
      for (const ch of this._def.checks) {
        if (ch.kind === "min") {
          if (min === null || ch.value > min)
            min = ch.value;
        }
      }
      return min != null ? new Date(min) : null;
    }
    get maxDate() {
      let max = null;
      for (const ch of this._def.checks) {
        if (ch.kind === "max") {
          if (max === null || ch.value < max)
            max = ch.value;
        }
      }
      return max != null ? new Date(max) : null;
    }
  };
  ZodDate.create = (params) => {
    return new ZodDate({
      checks: [],
      coerce: params?.coerce || false,
      typeName: ZodFirstPartyTypeKind.ZodDate,
      ...processCreateParams(params)
    });
  };
  var ZodSymbol = class extends ZodType {
    _parse(input) {
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.symbol) {
        const ctx = this._getOrReturnCtx(input);
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.symbol,
          received: ctx.parsedType
        });
        return INVALID;
      }
      return OK(input.data);
    }
  };
  ZodSymbol.create = (params) => {
    return new ZodSymbol({
      typeName: ZodFirstPartyTypeKind.ZodSymbol,
      ...processCreateParams(params)
    });
  };
  var ZodUndefined = class extends ZodType {
    _parse(input) {
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.undefined) {
        const ctx = this._getOrReturnCtx(input);
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.undefined,
          received: ctx.parsedType
        });
        return INVALID;
      }
      return OK(input.data);
    }
  };
  ZodUndefined.create = (params) => {
    return new ZodUndefined({
      typeName: ZodFirstPartyTypeKind.ZodUndefined,
      ...processCreateParams(params)
    });
  };
  var ZodNull = class extends ZodType {
    _parse(input) {
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.null) {
        const ctx = this._getOrReturnCtx(input);
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.null,
          received: ctx.parsedType
        });
        return INVALID;
      }
      return OK(input.data);
    }
  };
  ZodNull.create = (params) => {
    return new ZodNull({
      typeName: ZodFirstPartyTypeKind.ZodNull,
      ...processCreateParams(params)
    });
  };
  var ZodAny = class extends ZodType {
    constructor() {
      super(...arguments);
      this._any = true;
    }
    _parse(input) {
      return OK(input.data);
    }
  };
  ZodAny.create = (params) => {
    return new ZodAny({
      typeName: ZodFirstPartyTypeKind.ZodAny,
      ...processCreateParams(params)
    });
  };
  var ZodUnknown = class extends ZodType {
    constructor() {
      super(...arguments);
      this._unknown = true;
    }
    _parse(input) {
      return OK(input.data);
    }
  };
  ZodUnknown.create = (params) => {
    return new ZodUnknown({
      typeName: ZodFirstPartyTypeKind.ZodUnknown,
      ...processCreateParams(params)
    });
  };
  var ZodNever = class extends ZodType {
    _parse(input) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.never,
        received: ctx.parsedType
      });
      return INVALID;
    }
  };
  ZodNever.create = (params) => {
    return new ZodNever({
      typeName: ZodFirstPartyTypeKind.ZodNever,
      ...processCreateParams(params)
    });
  };
  var ZodVoid = class extends ZodType {
    _parse(input) {
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.undefined) {
        const ctx = this._getOrReturnCtx(input);
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.void,
          received: ctx.parsedType
        });
        return INVALID;
      }
      return OK(input.data);
    }
  };
  ZodVoid.create = (params) => {
    return new ZodVoid({
      typeName: ZodFirstPartyTypeKind.ZodVoid,
      ...processCreateParams(params)
    });
  };
  var ZodArray = class _ZodArray extends ZodType {
    _parse(input) {
      const { ctx, status } = this._processInputParams(input);
      const def = this._def;
      if (ctx.parsedType !== ZodParsedType.array) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.array,
          received: ctx.parsedType
        });
        return INVALID;
      }
      if (def.exactLength !== null) {
        const tooBig = ctx.data.length > def.exactLength.value;
        const tooSmall = ctx.data.length < def.exactLength.value;
        if (tooBig || tooSmall) {
          addIssueToContext(ctx, {
            code: tooBig ? ZodIssueCode.too_big : ZodIssueCode.too_small,
            minimum: tooSmall ? def.exactLength.value : void 0,
            maximum: tooBig ? def.exactLength.value : void 0,
            type: "array",
            inclusive: true,
            exact: true,
            message: def.exactLength.message
          });
          status.dirty();
        }
      }
      if (def.minLength !== null) {
        if (ctx.data.length < def.minLength.value) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: def.minLength.value,
            type: "array",
            inclusive: true,
            exact: false,
            message: def.minLength.message
          });
          status.dirty();
        }
      }
      if (def.maxLength !== null) {
        if (ctx.data.length > def.maxLength.value) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: def.maxLength.value,
            type: "array",
            inclusive: true,
            exact: false,
            message: def.maxLength.message
          });
          status.dirty();
        }
      }
      if (ctx.common.async) {
        return Promise.all([...ctx.data].map((item, i) => {
          return def.type._parseAsync(new ParseInputLazyPath(ctx, item, ctx.path, i));
        })).then((result2) => {
          return ParseStatus.mergeArray(status, result2);
        });
      }
      const result = [...ctx.data].map((item, i) => {
        return def.type._parseSync(new ParseInputLazyPath(ctx, item, ctx.path, i));
      });
      return ParseStatus.mergeArray(status, result);
    }
    get element() {
      return this._def.type;
    }
    min(minLength, message) {
      return new _ZodArray({
        ...this._def,
        minLength: { value: minLength, message: errorUtil.toString(message) }
      });
    }
    max(maxLength, message) {
      return new _ZodArray({
        ...this._def,
        maxLength: { value: maxLength, message: errorUtil.toString(message) }
      });
    }
    length(len, message) {
      return new _ZodArray({
        ...this._def,
        exactLength: { value: len, message: errorUtil.toString(message) }
      });
    }
    nonempty(message) {
      return this.min(1, message);
    }
  };
  ZodArray.create = (schema, params) => {
    return new ZodArray({
      type: schema,
      minLength: null,
      maxLength: null,
      exactLength: null,
      typeName: ZodFirstPartyTypeKind.ZodArray,
      ...processCreateParams(params)
    });
  };
  function deepPartialify(schema) {
    if (schema instanceof ZodObject) {
      const newShape = {};
      for (const key in schema.shape) {
        const fieldSchema = schema.shape[key];
        newShape[key] = ZodOptional.create(deepPartialify(fieldSchema));
      }
      return new ZodObject({
        ...schema._def,
        shape: () => newShape
      });
    } else if (schema instanceof ZodArray) {
      return new ZodArray({
        ...schema._def,
        type: deepPartialify(schema.element)
      });
    } else if (schema instanceof ZodOptional) {
      return ZodOptional.create(deepPartialify(schema.unwrap()));
    } else if (schema instanceof ZodNullable) {
      return ZodNullable.create(deepPartialify(schema.unwrap()));
    } else if (schema instanceof ZodTuple) {
      return ZodTuple.create(schema.items.map((item) => deepPartialify(item)));
    } else {
      return schema;
    }
  }
  var ZodObject = class _ZodObject extends ZodType {
    constructor() {
      super(...arguments);
      this._cached = null;
      this.nonstrict = this.passthrough;
      this.augment = this.extend;
    }
    _getCached() {
      if (this._cached !== null)
        return this._cached;
      const shape = this._def.shape();
      const keys = util.objectKeys(shape);
      this._cached = { shape, keys };
      return this._cached;
    }
    _parse(input) {
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.object) {
        const ctx2 = this._getOrReturnCtx(input);
        addIssueToContext(ctx2, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.object,
          received: ctx2.parsedType
        });
        return INVALID;
      }
      const { status, ctx } = this._processInputParams(input);
      const { shape, keys: shapeKeys } = this._getCached();
      const extraKeys = [];
      if (!(this._def.catchall instanceof ZodNever && this._def.unknownKeys === "strip")) {
        for (const key in ctx.data) {
          if (!shapeKeys.includes(key)) {
            extraKeys.push(key);
          }
        }
      }
      const pairs = [];
      for (const key of shapeKeys) {
        const keyValidator = shape[key];
        const value = ctx.data[key];
        pairs.push({
          key: { status: "valid", value: key },
          value: keyValidator._parse(new ParseInputLazyPath(ctx, value, ctx.path, key)),
          alwaysSet: key in ctx.data
        });
      }
      if (this._def.catchall instanceof ZodNever) {
        const unknownKeys = this._def.unknownKeys;
        if (unknownKeys === "passthrough") {
          for (const key of extraKeys) {
            pairs.push({
              key: { status: "valid", value: key },
              value: { status: "valid", value: ctx.data[key] }
            });
          }
        } else if (unknownKeys === "strict") {
          if (extraKeys.length > 0) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.unrecognized_keys,
              keys: extraKeys
            });
            status.dirty();
          }
        } else if (unknownKeys === "strip") {
        } else {
          throw new Error(`Internal ZodObject error: invalid unknownKeys value.`);
        }
      } else {
        const catchall = this._def.catchall;
        for (const key of extraKeys) {
          const value = ctx.data[key];
          pairs.push({
            key: { status: "valid", value: key },
            value: catchall._parse(
              new ParseInputLazyPath(ctx, value, ctx.path, key)
              //, ctx.child(key), value, getParsedType(value)
            ),
            alwaysSet: key in ctx.data
          });
        }
      }
      if (ctx.common.async) {
        return Promise.resolve().then(async () => {
          const syncPairs = [];
          for (const pair of pairs) {
            const key = await pair.key;
            const value = await pair.value;
            syncPairs.push({
              key,
              value,
              alwaysSet: pair.alwaysSet
            });
          }
          return syncPairs;
        }).then((syncPairs) => {
          return ParseStatus.mergeObjectSync(status, syncPairs);
        });
      } else {
        return ParseStatus.mergeObjectSync(status, pairs);
      }
    }
    get shape() {
      return this._def.shape();
    }
    strict(message) {
      errorUtil.errToObj;
      return new _ZodObject({
        ...this._def,
        unknownKeys: "strict",
        ...message !== void 0 ? {
          errorMap: (issue, ctx) => {
            const defaultError = this._def.errorMap?.(issue, ctx).message ?? ctx.defaultError;
            if (issue.code === "unrecognized_keys")
              return {
                message: errorUtil.errToObj(message).message ?? defaultError
              };
            return {
              message: defaultError
            };
          }
        } : {}
      });
    }
    strip() {
      return new _ZodObject({
        ...this._def,
        unknownKeys: "strip"
      });
    }
    passthrough() {
      return new _ZodObject({
        ...this._def,
        unknownKeys: "passthrough"
      });
    }
    // const AugmentFactory =
    //   <Def extends ZodObjectDef>(def: Def) =>
    //   <Augmentation extends ZodRawShape>(
    //     augmentation: Augmentation
    //   ): ZodObject<
    //     extendShape<ReturnType<Def["shape"]>, Augmentation>,
    //     Def["unknownKeys"],
    //     Def["catchall"]
    //   > => {
    //     return new ZodObject({
    //       ...def,
    //       shape: () => ({
    //         ...def.shape(),
    //         ...augmentation,
    //       }),
    //     }) as any;
    //   };
    extend(augmentation) {
      return new _ZodObject({
        ...this._def,
        shape: () => ({
          ...this._def.shape(),
          ...augmentation
        })
      });
    }
    /**
     * Prior to zod@1.0.12 there was a bug in the
     * inferred type of merged objects. Please
     * upgrade if you are experiencing issues.
     */
    merge(merging) {
      const merged = new _ZodObject({
        unknownKeys: merging._def.unknownKeys,
        catchall: merging._def.catchall,
        shape: () => ({
          ...this._def.shape(),
          ...merging._def.shape()
        }),
        typeName: ZodFirstPartyTypeKind.ZodObject
      });
      return merged;
    }
    // merge<
    //   Incoming extends AnyZodObject,
    //   Augmentation extends Incoming["shape"],
    //   NewOutput extends {
    //     [k in keyof Augmentation | keyof Output]: k extends keyof Augmentation
    //       ? Augmentation[k]["_output"]
    //       : k extends keyof Output
    //       ? Output[k]
    //       : never;
    //   },
    //   NewInput extends {
    //     [k in keyof Augmentation | keyof Input]: k extends keyof Augmentation
    //       ? Augmentation[k]["_input"]
    //       : k extends keyof Input
    //       ? Input[k]
    //       : never;
    //   }
    // >(
    //   merging: Incoming
    // ): ZodObject<
    //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
    //   Incoming["_def"]["unknownKeys"],
    //   Incoming["_def"]["catchall"],
    //   NewOutput,
    //   NewInput
    // > {
    //   const merged: any = new ZodObject({
    //     unknownKeys: merging._def.unknownKeys,
    //     catchall: merging._def.catchall,
    //     shape: () =>
    //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
    //     typeName: ZodFirstPartyTypeKind.ZodObject,
    //   }) as any;
    //   return merged;
    // }
    setKey(key, schema) {
      return this.augment({ [key]: schema });
    }
    // merge<Incoming extends AnyZodObject>(
    //   merging: Incoming
    // ): //ZodObject<T & Incoming["_shape"], UnknownKeys, Catchall> = (merging) => {
    // ZodObject<
    //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
    //   Incoming["_def"]["unknownKeys"],
    //   Incoming["_def"]["catchall"]
    // > {
    //   // const mergedShape = objectUtil.mergeShapes(
    //   //   this._def.shape(),
    //   //   merging._def.shape()
    //   // );
    //   const merged: any = new ZodObject({
    //     unknownKeys: merging._def.unknownKeys,
    //     catchall: merging._def.catchall,
    //     shape: () =>
    //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
    //     typeName: ZodFirstPartyTypeKind.ZodObject,
    //   }) as any;
    //   return merged;
    // }
    catchall(index) {
      return new _ZodObject({
        ...this._def,
        catchall: index
      });
    }
    pick(mask) {
      const shape = {};
      for (const key of util.objectKeys(mask)) {
        if (mask[key] && this.shape[key]) {
          shape[key] = this.shape[key];
        }
      }
      return new _ZodObject({
        ...this._def,
        shape: () => shape
      });
    }
    omit(mask) {
      const shape = {};
      for (const key of util.objectKeys(this.shape)) {
        if (!mask[key]) {
          shape[key] = this.shape[key];
        }
      }
      return new _ZodObject({
        ...this._def,
        shape: () => shape
      });
    }
    /**
     * @deprecated
     */
    deepPartial() {
      return deepPartialify(this);
    }
    partial(mask) {
      const newShape = {};
      for (const key of util.objectKeys(this.shape)) {
        const fieldSchema = this.shape[key];
        if (mask && !mask[key]) {
          newShape[key] = fieldSchema;
        } else {
          newShape[key] = fieldSchema.optional();
        }
      }
      return new _ZodObject({
        ...this._def,
        shape: () => newShape
      });
    }
    required(mask) {
      const newShape = {};
      for (const key of util.objectKeys(this.shape)) {
        if (mask && !mask[key]) {
          newShape[key] = this.shape[key];
        } else {
          const fieldSchema = this.shape[key];
          let newField = fieldSchema;
          while (newField instanceof ZodOptional) {
            newField = newField._def.innerType;
          }
          newShape[key] = newField;
        }
      }
      return new _ZodObject({
        ...this._def,
        shape: () => newShape
      });
    }
    keyof() {
      return createZodEnum(util.objectKeys(this.shape));
    }
  };
  ZodObject.create = (shape, params) => {
    return new ZodObject({
      shape: () => shape,
      unknownKeys: "strip",
      catchall: ZodNever.create(),
      typeName: ZodFirstPartyTypeKind.ZodObject,
      ...processCreateParams(params)
    });
  };
  ZodObject.strictCreate = (shape, params) => {
    return new ZodObject({
      shape: () => shape,
      unknownKeys: "strict",
      catchall: ZodNever.create(),
      typeName: ZodFirstPartyTypeKind.ZodObject,
      ...processCreateParams(params)
    });
  };
  ZodObject.lazycreate = (shape, params) => {
    return new ZodObject({
      shape,
      unknownKeys: "strip",
      catchall: ZodNever.create(),
      typeName: ZodFirstPartyTypeKind.ZodObject,
      ...processCreateParams(params)
    });
  };
  var ZodUnion = class extends ZodType {
    _parse(input) {
      const { ctx } = this._processInputParams(input);
      const options = this._def.options;
      function handleResults(results) {
        for (const result of results) {
          if (result.result.status === "valid") {
            return result.result;
          }
        }
        for (const result of results) {
          if (result.result.status === "dirty") {
            ctx.common.issues.push(...result.ctx.common.issues);
            return result.result;
          }
        }
        const unionErrors = results.map((result) => new ZodError(result.ctx.common.issues));
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_union,
          unionErrors
        });
        return INVALID;
      }
      if (ctx.common.async) {
        return Promise.all(options.map(async (option) => {
          const childCtx = {
            ...ctx,
            common: {
              ...ctx.common,
              issues: []
            },
            parent: null
          };
          return {
            result: await option._parseAsync({
              data: ctx.data,
              path: ctx.path,
              parent: childCtx
            }),
            ctx: childCtx
          };
        })).then(handleResults);
      } else {
        let dirty = void 0;
        const issues = [];
        for (const option of options) {
          const childCtx = {
            ...ctx,
            common: {
              ...ctx.common,
              issues: []
            },
            parent: null
          };
          const result = option._parseSync({
            data: ctx.data,
            path: ctx.path,
            parent: childCtx
          });
          if (result.status === "valid") {
            return result;
          } else if (result.status === "dirty" && !dirty) {
            dirty = { result, ctx: childCtx };
          }
          if (childCtx.common.issues.length) {
            issues.push(childCtx.common.issues);
          }
        }
        if (dirty) {
          ctx.common.issues.push(...dirty.ctx.common.issues);
          return dirty.result;
        }
        const unionErrors = issues.map((issues2) => new ZodError(issues2));
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_union,
          unionErrors
        });
        return INVALID;
      }
    }
    get options() {
      return this._def.options;
    }
  };
  ZodUnion.create = (types, params) => {
    return new ZodUnion({
      options: types,
      typeName: ZodFirstPartyTypeKind.ZodUnion,
      ...processCreateParams(params)
    });
  };
  var getDiscriminator = (type) => {
    if (type instanceof ZodLazy) {
      return getDiscriminator(type.schema);
    } else if (type instanceof ZodEffects) {
      return getDiscriminator(type.innerType());
    } else if (type instanceof ZodLiteral) {
      return [type.value];
    } else if (type instanceof ZodEnum) {
      return type.options;
    } else if (type instanceof ZodNativeEnum) {
      return util.objectValues(type.enum);
    } else if (type instanceof ZodDefault) {
      return getDiscriminator(type._def.innerType);
    } else if (type instanceof ZodUndefined) {
      return [void 0];
    } else if (type instanceof ZodNull) {
      return [null];
    } else if (type instanceof ZodOptional) {
      return [void 0, ...getDiscriminator(type.unwrap())];
    } else if (type instanceof ZodNullable) {
      return [null, ...getDiscriminator(type.unwrap())];
    } else if (type instanceof ZodBranded) {
      return getDiscriminator(type.unwrap());
    } else if (type instanceof ZodReadonly) {
      return getDiscriminator(type.unwrap());
    } else if (type instanceof ZodCatch) {
      return getDiscriminator(type._def.innerType);
    } else {
      return [];
    }
  };
  var ZodDiscriminatedUnion = class _ZodDiscriminatedUnion extends ZodType {
    _parse(input) {
      const { ctx } = this._processInputParams(input);
      if (ctx.parsedType !== ZodParsedType.object) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.object,
          received: ctx.parsedType
        });
        return INVALID;
      }
      const discriminator = this.discriminator;
      const discriminatorValue = ctx.data[discriminator];
      const option = this.optionsMap.get(discriminatorValue);
      if (!option) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_union_discriminator,
          options: Array.from(this.optionsMap.keys()),
          path: [discriminator]
        });
        return INVALID;
      }
      if (ctx.common.async) {
        return option._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
      } else {
        return option._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
      }
    }
    get discriminator() {
      return this._def.discriminator;
    }
    get options() {
      return this._def.options;
    }
    get optionsMap() {
      return this._def.optionsMap;
    }
    /**
     * The constructor of the discriminated union schema. Its behaviour is very similar to that of the normal z.union() constructor.
     * However, it only allows a union of objects, all of which need to share a discriminator property. This property must
     * have a different value for each object in the union.
     * @param discriminator the name of the discriminator property
     * @param types an array of object schemas
     * @param params
     */
    static create(discriminator, options, params) {
      const optionsMap = /* @__PURE__ */ new Map();
      for (const type of options) {
        const discriminatorValues = getDiscriminator(type.shape[discriminator]);
        if (!discriminatorValues.length) {
          throw new Error(`A discriminator value for key \`${discriminator}\` could not be extracted from all schema options`);
        }
        for (const value of discriminatorValues) {
          if (optionsMap.has(value)) {
            throw new Error(`Discriminator property ${String(discriminator)} has duplicate value ${String(value)}`);
          }
          optionsMap.set(value, type);
        }
      }
      return new _ZodDiscriminatedUnion({
        typeName: ZodFirstPartyTypeKind.ZodDiscriminatedUnion,
        discriminator,
        options,
        optionsMap,
        ...processCreateParams(params)
      });
    }
  };
  function mergeValues(a, b) {
    const aType = getParsedType(a);
    const bType = getParsedType(b);
    if (a === b) {
      return { valid: true, data: a };
    } else if (aType === ZodParsedType.object && bType === ZodParsedType.object) {
      const bKeys = util.objectKeys(b);
      const sharedKeys = util.objectKeys(a).filter((key) => bKeys.indexOf(key) !== -1);
      const newObj = { ...a, ...b };
      for (const key of sharedKeys) {
        const sharedValue = mergeValues(a[key], b[key]);
        if (!sharedValue.valid) {
          return { valid: false };
        }
        newObj[key] = sharedValue.data;
      }
      return { valid: true, data: newObj };
    } else if (aType === ZodParsedType.array && bType === ZodParsedType.array) {
      if (a.length !== b.length) {
        return { valid: false };
      }
      const newArray = [];
      for (let index = 0; index < a.length; index++) {
        const itemA = a[index];
        const itemB = b[index];
        const sharedValue = mergeValues(itemA, itemB);
        if (!sharedValue.valid) {
          return { valid: false };
        }
        newArray.push(sharedValue.data);
      }
      return { valid: true, data: newArray };
    } else if (aType === ZodParsedType.date && bType === ZodParsedType.date && +a === +b) {
      return { valid: true, data: a };
    } else {
      return { valid: false };
    }
  }
  var ZodIntersection = class extends ZodType {
    _parse(input) {
      const { status, ctx } = this._processInputParams(input);
      const handleParsed = (parsedLeft, parsedRight) => {
        if (isAborted(parsedLeft) || isAborted(parsedRight)) {
          return INVALID;
        }
        const merged = mergeValues(parsedLeft.value, parsedRight.value);
        if (!merged.valid) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_intersection_types
          });
          return INVALID;
        }
        if (isDirty(parsedLeft) || isDirty(parsedRight)) {
          status.dirty();
        }
        return { status: status.value, value: merged.data };
      };
      if (ctx.common.async) {
        return Promise.all([
          this._def.left._parseAsync({
            data: ctx.data,
            path: ctx.path,
            parent: ctx
          }),
          this._def.right._parseAsync({
            data: ctx.data,
            path: ctx.path,
            parent: ctx
          })
        ]).then(([left, right]) => handleParsed(left, right));
      } else {
        return handleParsed(this._def.left._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        }), this._def.right._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        }));
      }
    }
  };
  ZodIntersection.create = (left, right, params) => {
    return new ZodIntersection({
      left,
      right,
      typeName: ZodFirstPartyTypeKind.ZodIntersection,
      ...processCreateParams(params)
    });
  };
  var ZodTuple = class _ZodTuple extends ZodType {
    _parse(input) {
      const { status, ctx } = this._processInputParams(input);
      if (ctx.parsedType !== ZodParsedType.array) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.array,
          received: ctx.parsedType
        });
        return INVALID;
      }
      if (ctx.data.length < this._def.items.length) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: this._def.items.length,
          inclusive: true,
          exact: false,
          type: "array"
        });
        return INVALID;
      }
      const rest = this._def.rest;
      if (!rest && ctx.data.length > this._def.items.length) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: this._def.items.length,
          inclusive: true,
          exact: false,
          type: "array"
        });
        status.dirty();
      }
      const items = [...ctx.data].map((item, itemIndex) => {
        const schema = this._def.items[itemIndex] || this._def.rest;
        if (!schema)
          return null;
        return schema._parse(new ParseInputLazyPath(ctx, item, ctx.path, itemIndex));
      }).filter((x) => !!x);
      if (ctx.common.async) {
        return Promise.all(items).then((results) => {
          return ParseStatus.mergeArray(status, results);
        });
      } else {
        return ParseStatus.mergeArray(status, items);
      }
    }
    get items() {
      return this._def.items;
    }
    rest(rest) {
      return new _ZodTuple({
        ...this._def,
        rest
      });
    }
  };
  ZodTuple.create = (schemas, params) => {
    if (!Array.isArray(schemas)) {
      throw new Error("You must pass an array of schemas to z.tuple([ ... ])");
    }
    return new ZodTuple({
      items: schemas,
      typeName: ZodFirstPartyTypeKind.ZodTuple,
      rest: null,
      ...processCreateParams(params)
    });
  };
  var ZodRecord = class _ZodRecord extends ZodType {
    get keySchema() {
      return this._def.keyType;
    }
    get valueSchema() {
      return this._def.valueType;
    }
    _parse(input) {
      const { status, ctx } = this._processInputParams(input);
      if (ctx.parsedType !== ZodParsedType.object) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.object,
          received: ctx.parsedType
        });
        return INVALID;
      }
      const pairs = [];
      const keyType = this._def.keyType;
      const valueType = this._def.valueType;
      for (const key in ctx.data) {
        pairs.push({
          key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, key)),
          value: valueType._parse(new ParseInputLazyPath(ctx, ctx.data[key], ctx.path, key)),
          alwaysSet: key in ctx.data
        });
      }
      if (ctx.common.async) {
        return ParseStatus.mergeObjectAsync(status, pairs);
      } else {
        return ParseStatus.mergeObjectSync(status, pairs);
      }
    }
    get element() {
      return this._def.valueType;
    }
    static create(first, second, third) {
      if (second instanceof ZodType) {
        return new _ZodRecord({
          keyType: first,
          valueType: second,
          typeName: ZodFirstPartyTypeKind.ZodRecord,
          ...processCreateParams(third)
        });
      }
      return new _ZodRecord({
        keyType: ZodString.create(),
        valueType: first,
        typeName: ZodFirstPartyTypeKind.ZodRecord,
        ...processCreateParams(second)
      });
    }
  };
  var ZodMap = class extends ZodType {
    get keySchema() {
      return this._def.keyType;
    }
    get valueSchema() {
      return this._def.valueType;
    }
    _parse(input) {
      const { status, ctx } = this._processInputParams(input);
      if (ctx.parsedType !== ZodParsedType.map) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.map,
          received: ctx.parsedType
        });
        return INVALID;
      }
      const keyType = this._def.keyType;
      const valueType = this._def.valueType;
      const pairs = [...ctx.data.entries()].map(([key, value], index) => {
        return {
          key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, [index, "key"])),
          value: valueType._parse(new ParseInputLazyPath(ctx, value, ctx.path, [index, "value"]))
        };
      });
      if (ctx.common.async) {
        const finalMap = /* @__PURE__ */ new Map();
        return Promise.resolve().then(async () => {
          for (const pair of pairs) {
            const key = await pair.key;
            const value = await pair.value;
            if (key.status === "aborted" || value.status === "aborted") {
              return INVALID;
            }
            if (key.status === "dirty" || value.status === "dirty") {
              status.dirty();
            }
            finalMap.set(key.value, value.value);
          }
          return { status: status.value, value: finalMap };
        });
      } else {
        const finalMap = /* @__PURE__ */ new Map();
        for (const pair of pairs) {
          const key = pair.key;
          const value = pair.value;
          if (key.status === "aborted" || value.status === "aborted") {
            return INVALID;
          }
          if (key.status === "dirty" || value.status === "dirty") {
            status.dirty();
          }
          finalMap.set(key.value, value.value);
        }
        return { status: status.value, value: finalMap };
      }
    }
  };
  ZodMap.create = (keyType, valueType, params) => {
    return new ZodMap({
      valueType,
      keyType,
      typeName: ZodFirstPartyTypeKind.ZodMap,
      ...processCreateParams(params)
    });
  };
  var ZodSet = class _ZodSet extends ZodType {
    _parse(input) {
      const { status, ctx } = this._processInputParams(input);
      if (ctx.parsedType !== ZodParsedType.set) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.set,
          received: ctx.parsedType
        });
        return INVALID;
      }
      const def = this._def;
      if (def.minSize !== null) {
        if (ctx.data.size < def.minSize.value) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: def.minSize.value,
            type: "set",
            inclusive: true,
            exact: false,
            message: def.minSize.message
          });
          status.dirty();
        }
      }
      if (def.maxSize !== null) {
        if (ctx.data.size > def.maxSize.value) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: def.maxSize.value,
            type: "set",
            inclusive: true,
            exact: false,
            message: def.maxSize.message
          });
          status.dirty();
        }
      }
      const valueType = this._def.valueType;
      function finalizeSet(elements2) {
        const parsedSet = /* @__PURE__ */ new Set();
        for (const element of elements2) {
          if (element.status === "aborted")
            return INVALID;
          if (element.status === "dirty")
            status.dirty();
          parsedSet.add(element.value);
        }
        return { status: status.value, value: parsedSet };
      }
      const elements = [...ctx.data.values()].map((item, i) => valueType._parse(new ParseInputLazyPath(ctx, item, ctx.path, i)));
      if (ctx.common.async) {
        return Promise.all(elements).then((elements2) => finalizeSet(elements2));
      } else {
        return finalizeSet(elements);
      }
    }
    min(minSize, message) {
      return new _ZodSet({
        ...this._def,
        minSize: { value: minSize, message: errorUtil.toString(message) }
      });
    }
    max(maxSize, message) {
      return new _ZodSet({
        ...this._def,
        maxSize: { value: maxSize, message: errorUtil.toString(message) }
      });
    }
    size(size, message) {
      return this.min(size, message).max(size, message);
    }
    nonempty(message) {
      return this.min(1, message);
    }
  };
  ZodSet.create = (valueType, params) => {
    return new ZodSet({
      valueType,
      minSize: null,
      maxSize: null,
      typeName: ZodFirstPartyTypeKind.ZodSet,
      ...processCreateParams(params)
    });
  };
  var ZodFunction = class _ZodFunction extends ZodType {
    constructor() {
      super(...arguments);
      this.validate = this.implement;
    }
    _parse(input) {
      const { ctx } = this._processInputParams(input);
      if (ctx.parsedType !== ZodParsedType.function) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.function,
          received: ctx.parsedType
        });
        return INVALID;
      }
      function makeArgsIssue(args, error) {
        return makeIssue({
          data: args,
          path: ctx.path,
          errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
          issueData: {
            code: ZodIssueCode.invalid_arguments,
            argumentsError: error
          }
        });
      }
      function makeReturnsIssue(returns, error) {
        return makeIssue({
          data: returns,
          path: ctx.path,
          errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
          issueData: {
            code: ZodIssueCode.invalid_return_type,
            returnTypeError: error
          }
        });
      }
      const params = { errorMap: ctx.common.contextualErrorMap };
      const fn = ctx.data;
      if (this._def.returns instanceof ZodPromise) {
        const me = this;
        return OK(async function(...args) {
          const error = new ZodError([]);
          const parsedArgs = await me._def.args.parseAsync(args, params).catch((e) => {
            error.addIssue(makeArgsIssue(args, e));
            throw error;
          });
          const result = await Reflect.apply(fn, this, parsedArgs);
          const parsedReturns = await me._def.returns._def.type.parseAsync(result, params).catch((e) => {
            error.addIssue(makeReturnsIssue(result, e));
            throw error;
          });
          return parsedReturns;
        });
      } else {
        const me = this;
        return OK(function(...args) {
          const parsedArgs = me._def.args.safeParse(args, params);
          if (!parsedArgs.success) {
            throw new ZodError([makeArgsIssue(args, parsedArgs.error)]);
          }
          const result = Reflect.apply(fn, this, parsedArgs.data);
          const parsedReturns = me._def.returns.safeParse(result, params);
          if (!parsedReturns.success) {
            throw new ZodError([makeReturnsIssue(result, parsedReturns.error)]);
          }
          return parsedReturns.data;
        });
      }
    }
    parameters() {
      return this._def.args;
    }
    returnType() {
      return this._def.returns;
    }
    args(...items) {
      return new _ZodFunction({
        ...this._def,
        args: ZodTuple.create(items).rest(ZodUnknown.create())
      });
    }
    returns(returnType) {
      return new _ZodFunction({
        ...this._def,
        returns: returnType
      });
    }
    implement(func) {
      const validatedFunc = this.parse(func);
      return validatedFunc;
    }
    strictImplement(func) {
      const validatedFunc = this.parse(func);
      return validatedFunc;
    }
    static create(args, returns, params) {
      return new _ZodFunction({
        args: args ? args : ZodTuple.create([]).rest(ZodUnknown.create()),
        returns: returns || ZodUnknown.create(),
        typeName: ZodFirstPartyTypeKind.ZodFunction,
        ...processCreateParams(params)
      });
    }
  };
  var ZodLazy = class extends ZodType {
    get schema() {
      return this._def.getter();
    }
    _parse(input) {
      const { ctx } = this._processInputParams(input);
      const lazySchema = this._def.getter();
      return lazySchema._parse({ data: ctx.data, path: ctx.path, parent: ctx });
    }
  };
  ZodLazy.create = (getter, params) => {
    return new ZodLazy({
      getter,
      typeName: ZodFirstPartyTypeKind.ZodLazy,
      ...processCreateParams(params)
    });
  };
  var ZodLiteral = class extends ZodType {
    _parse(input) {
      if (input.data !== this._def.value) {
        const ctx = this._getOrReturnCtx(input);
        addIssueToContext(ctx, {
          received: ctx.data,
          code: ZodIssueCode.invalid_literal,
          expected: this._def.value
        });
        return INVALID;
      }
      return { status: "valid", value: input.data };
    }
    get value() {
      return this._def.value;
    }
  };
  ZodLiteral.create = (value, params) => {
    return new ZodLiteral({
      value,
      typeName: ZodFirstPartyTypeKind.ZodLiteral,
      ...processCreateParams(params)
    });
  };
  function createZodEnum(values, params) {
    return new ZodEnum({
      values,
      typeName: ZodFirstPartyTypeKind.ZodEnum,
      ...processCreateParams(params)
    });
  }
  var ZodEnum = class _ZodEnum extends ZodType {
    _parse(input) {
      if (typeof input.data !== "string") {
        const ctx = this._getOrReturnCtx(input);
        const expectedValues = this._def.values;
        addIssueToContext(ctx, {
          expected: util.joinValues(expectedValues),
          received: ctx.parsedType,
          code: ZodIssueCode.invalid_type
        });
        return INVALID;
      }
      if (!this._cache) {
        this._cache = new Set(this._def.values);
      }
      if (!this._cache.has(input.data)) {
        const ctx = this._getOrReturnCtx(input);
        const expectedValues = this._def.values;
        addIssueToContext(ctx, {
          received: ctx.data,
          code: ZodIssueCode.invalid_enum_value,
          options: expectedValues
        });
        return INVALID;
      }
      return OK(input.data);
    }
    get options() {
      return this._def.values;
    }
    get enum() {
      const enumValues = {};
      for (const val of this._def.values) {
        enumValues[val] = val;
      }
      return enumValues;
    }
    get Values() {
      const enumValues = {};
      for (const val of this._def.values) {
        enumValues[val] = val;
      }
      return enumValues;
    }
    get Enum() {
      const enumValues = {};
      for (const val of this._def.values) {
        enumValues[val] = val;
      }
      return enumValues;
    }
    extract(values, newDef = this._def) {
      return _ZodEnum.create(values, {
        ...this._def,
        ...newDef
      });
    }
    exclude(values, newDef = this._def) {
      return _ZodEnum.create(this.options.filter((opt) => !values.includes(opt)), {
        ...this._def,
        ...newDef
      });
    }
  };
  ZodEnum.create = createZodEnum;
  var ZodNativeEnum = class extends ZodType {
    _parse(input) {
      const nativeEnumValues = util.getValidEnumValues(this._def.values);
      const ctx = this._getOrReturnCtx(input);
      if (ctx.parsedType !== ZodParsedType.string && ctx.parsedType !== ZodParsedType.number) {
        const expectedValues = util.objectValues(nativeEnumValues);
        addIssueToContext(ctx, {
          expected: util.joinValues(expectedValues),
          received: ctx.parsedType,
          code: ZodIssueCode.invalid_type
        });
        return INVALID;
      }
      if (!this._cache) {
        this._cache = new Set(util.getValidEnumValues(this._def.values));
      }
      if (!this._cache.has(input.data)) {
        const expectedValues = util.objectValues(nativeEnumValues);
        addIssueToContext(ctx, {
          received: ctx.data,
          code: ZodIssueCode.invalid_enum_value,
          options: expectedValues
        });
        return INVALID;
      }
      return OK(input.data);
    }
    get enum() {
      return this._def.values;
    }
  };
  ZodNativeEnum.create = (values, params) => {
    return new ZodNativeEnum({
      values,
      typeName: ZodFirstPartyTypeKind.ZodNativeEnum,
      ...processCreateParams(params)
    });
  };
  var ZodPromise = class extends ZodType {
    unwrap() {
      return this._def.type;
    }
    _parse(input) {
      const { ctx } = this._processInputParams(input);
      if (ctx.parsedType !== ZodParsedType.promise && ctx.common.async === false) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.promise,
          received: ctx.parsedType
        });
        return INVALID;
      }
      const promisified = ctx.parsedType === ZodParsedType.promise ? ctx.data : Promise.resolve(ctx.data);
      return OK(promisified.then((data) => {
        return this._def.type.parseAsync(data, {
          path: ctx.path,
          errorMap: ctx.common.contextualErrorMap
        });
      }));
    }
  };
  ZodPromise.create = (schema, params) => {
    return new ZodPromise({
      type: schema,
      typeName: ZodFirstPartyTypeKind.ZodPromise,
      ...processCreateParams(params)
    });
  };
  var ZodEffects = class extends ZodType {
    innerType() {
      return this._def.schema;
    }
    sourceType() {
      return this._def.schema._def.typeName === ZodFirstPartyTypeKind.ZodEffects ? this._def.schema.sourceType() : this._def.schema;
    }
    _parse(input) {
      const { status, ctx } = this._processInputParams(input);
      const effect = this._def.effect || null;
      const checkCtx = {
        addIssue: (arg) => {
          addIssueToContext(ctx, arg);
          if (arg.fatal) {
            status.abort();
          } else {
            status.dirty();
          }
        },
        get path() {
          return ctx.path;
        }
      };
      checkCtx.addIssue = checkCtx.addIssue.bind(checkCtx);
      if (effect.type === "preprocess") {
        const processed = effect.transform(ctx.data, checkCtx);
        if (ctx.common.async) {
          return Promise.resolve(processed).then(async (processed2) => {
            if (status.value === "aborted")
              return INVALID;
            const result = await this._def.schema._parseAsync({
              data: processed2,
              path: ctx.path,
              parent: ctx
            });
            if (result.status === "aborted")
              return INVALID;
            if (result.status === "dirty")
              return DIRTY(result.value);
            if (status.value === "dirty")
              return DIRTY(result.value);
            return result;
          });
        } else {
          if (status.value === "aborted")
            return INVALID;
          const result = this._def.schema._parseSync({
            data: processed,
            path: ctx.path,
            parent: ctx
          });
          if (result.status === "aborted")
            return INVALID;
          if (result.status === "dirty")
            return DIRTY(result.value);
          if (status.value === "dirty")
            return DIRTY(result.value);
          return result;
        }
      }
      if (effect.type === "refinement") {
        const executeRefinement = (acc) => {
          const result = effect.refinement(acc, checkCtx);
          if (ctx.common.async) {
            return Promise.resolve(result);
          }
          if (result instanceof Promise) {
            throw new Error("Async refinement encountered during synchronous parse operation. Use .parseAsync instead.");
          }
          return acc;
        };
        if (ctx.common.async === false) {
          const inner = this._def.schema._parseSync({
            data: ctx.data,
            path: ctx.path,
            parent: ctx
          });
          if (inner.status === "aborted")
            return INVALID;
          if (inner.status === "dirty")
            status.dirty();
          executeRefinement(inner.value);
          return { status: status.value, value: inner.value };
        } else {
          return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((inner) => {
            if (inner.status === "aborted")
              return INVALID;
            if (inner.status === "dirty")
              status.dirty();
            return executeRefinement(inner.value).then(() => {
              return { status: status.value, value: inner.value };
            });
          });
        }
      }
      if (effect.type === "transform") {
        if (ctx.common.async === false) {
          const base = this._def.schema._parseSync({
            data: ctx.data,
            path: ctx.path,
            parent: ctx
          });
          if (!isValid(base))
            return INVALID;
          const result = effect.transform(base.value, checkCtx);
          if (result instanceof Promise) {
            throw new Error(`Asynchronous transform encountered during synchronous parse operation. Use .parseAsync instead.`);
          }
          return { status: status.value, value: result };
        } else {
          return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((base) => {
            if (!isValid(base))
              return INVALID;
            return Promise.resolve(effect.transform(base.value, checkCtx)).then((result) => ({
              status: status.value,
              value: result
            }));
          });
        }
      }
      util.assertNever(effect);
    }
  };
  ZodEffects.create = (schema, effect, params) => {
    return new ZodEffects({
      schema,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect,
      ...processCreateParams(params)
    });
  };
  ZodEffects.createWithPreprocess = (preprocess, schema, params) => {
    return new ZodEffects({
      schema,
      effect: { type: "preprocess", transform: preprocess },
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      ...processCreateParams(params)
    });
  };
  var ZodOptional = class extends ZodType {
    _parse(input) {
      const parsedType = this._getType(input);
      if (parsedType === ZodParsedType.undefined) {
        return OK(void 0);
      }
      return this._def.innerType._parse(input);
    }
    unwrap() {
      return this._def.innerType;
    }
  };
  ZodOptional.create = (type, params) => {
    return new ZodOptional({
      innerType: type,
      typeName: ZodFirstPartyTypeKind.ZodOptional,
      ...processCreateParams(params)
    });
  };
  var ZodNullable = class extends ZodType {
    _parse(input) {
      const parsedType = this._getType(input);
      if (parsedType === ZodParsedType.null) {
        return OK(null);
      }
      return this._def.innerType._parse(input);
    }
    unwrap() {
      return this._def.innerType;
    }
  };
  ZodNullable.create = (type, params) => {
    return new ZodNullable({
      innerType: type,
      typeName: ZodFirstPartyTypeKind.ZodNullable,
      ...processCreateParams(params)
    });
  };
  var ZodDefault = class extends ZodType {
    _parse(input) {
      const { ctx } = this._processInputParams(input);
      let data = ctx.data;
      if (ctx.parsedType === ZodParsedType.undefined) {
        data = this._def.defaultValue();
      }
      return this._def.innerType._parse({
        data,
        path: ctx.path,
        parent: ctx
      });
    }
    removeDefault() {
      return this._def.innerType;
    }
  };
  ZodDefault.create = (type, params) => {
    return new ZodDefault({
      innerType: type,
      typeName: ZodFirstPartyTypeKind.ZodDefault,
      defaultValue: typeof params.default === "function" ? params.default : () => params.default,
      ...processCreateParams(params)
    });
  };
  var ZodCatch = class extends ZodType {
    _parse(input) {
      const { ctx } = this._processInputParams(input);
      const newCtx = {
        ...ctx,
        common: {
          ...ctx.common,
          issues: []
        }
      };
      const result = this._def.innerType._parse({
        data: newCtx.data,
        path: newCtx.path,
        parent: {
          ...newCtx
        }
      });
      if (isAsync(result)) {
        return result.then((result2) => {
          return {
            status: "valid",
            value: result2.status === "valid" ? result2.value : this._def.catchValue({
              get error() {
                return new ZodError(newCtx.common.issues);
              },
              input: newCtx.data
            })
          };
        });
      } else {
        return {
          status: "valid",
          value: result.status === "valid" ? result.value : this._def.catchValue({
            get error() {
              return new ZodError(newCtx.common.issues);
            },
            input: newCtx.data
          })
        };
      }
    }
    removeCatch() {
      return this._def.innerType;
    }
  };
  ZodCatch.create = (type, params) => {
    return new ZodCatch({
      innerType: type,
      typeName: ZodFirstPartyTypeKind.ZodCatch,
      catchValue: typeof params.catch === "function" ? params.catch : () => params.catch,
      ...processCreateParams(params)
    });
  };
  var ZodNaN = class extends ZodType {
    _parse(input) {
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.nan) {
        const ctx = this._getOrReturnCtx(input);
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.nan,
          received: ctx.parsedType
        });
        return INVALID;
      }
      return { status: "valid", value: input.data };
    }
  };
  ZodNaN.create = (params) => {
    return new ZodNaN({
      typeName: ZodFirstPartyTypeKind.ZodNaN,
      ...processCreateParams(params)
    });
  };
  var BRAND = /* @__PURE__ */ Symbol("zod_brand");
  var ZodBranded = class extends ZodType {
    _parse(input) {
      const { ctx } = this._processInputParams(input);
      const data = ctx.data;
      return this._def.type._parse({
        data,
        path: ctx.path,
        parent: ctx
      });
    }
    unwrap() {
      return this._def.type;
    }
  };
  var ZodPipeline = class _ZodPipeline extends ZodType {
    _parse(input) {
      const { status, ctx } = this._processInputParams(input);
      if (ctx.common.async) {
        const handleAsync = async () => {
          const inResult = await this._def.in._parseAsync({
            data: ctx.data,
            path: ctx.path,
            parent: ctx
          });
          if (inResult.status === "aborted")
            return INVALID;
          if (inResult.status === "dirty") {
            status.dirty();
            return DIRTY(inResult.value);
          } else {
            return this._def.out._parseAsync({
              data: inResult.value,
              path: ctx.path,
              parent: ctx
            });
          }
        };
        return handleAsync();
      } else {
        const inResult = this._def.in._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inResult.status === "aborted")
          return INVALID;
        if (inResult.status === "dirty") {
          status.dirty();
          return {
            status: "dirty",
            value: inResult.value
          };
        } else {
          return this._def.out._parseSync({
            data: inResult.value,
            path: ctx.path,
            parent: ctx
          });
        }
      }
    }
    static create(a, b) {
      return new _ZodPipeline({
        in: a,
        out: b,
        typeName: ZodFirstPartyTypeKind.ZodPipeline
      });
    }
  };
  var ZodReadonly = class extends ZodType {
    _parse(input) {
      const result = this._def.innerType._parse(input);
      const freeze = (data) => {
        if (isValid(data)) {
          data.value = Object.freeze(data.value);
        }
        return data;
      };
      return isAsync(result) ? result.then((data) => freeze(data)) : freeze(result);
    }
    unwrap() {
      return this._def.innerType;
    }
  };
  ZodReadonly.create = (type, params) => {
    return new ZodReadonly({
      innerType: type,
      typeName: ZodFirstPartyTypeKind.ZodReadonly,
      ...processCreateParams(params)
    });
  };
  function cleanParams(params, data) {
    const p = typeof params === "function" ? params(data) : typeof params === "string" ? { message: params } : params;
    const p2 = typeof p === "string" ? { message: p } : p;
    return p2;
  }
  function custom(check, _params = {}, fatal) {
    if (check)
      return ZodAny.create().superRefine((data, ctx) => {
        const r = check(data);
        if (r instanceof Promise) {
          return r.then((r2) => {
            if (!r2) {
              const params = cleanParams(_params, data);
              const _fatal = params.fatal ?? fatal ?? true;
              ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
            }
          });
        }
        if (!r) {
          const params = cleanParams(_params, data);
          const _fatal = params.fatal ?? fatal ?? true;
          ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
        }
        return;
      });
    return ZodAny.create();
  }
  var late = {
    object: ZodObject.lazycreate
  };
  var ZodFirstPartyTypeKind;
  (function(ZodFirstPartyTypeKind2) {
    ZodFirstPartyTypeKind2["ZodString"] = "ZodString";
    ZodFirstPartyTypeKind2["ZodNumber"] = "ZodNumber";
    ZodFirstPartyTypeKind2["ZodNaN"] = "ZodNaN";
    ZodFirstPartyTypeKind2["ZodBigInt"] = "ZodBigInt";
    ZodFirstPartyTypeKind2["ZodBoolean"] = "ZodBoolean";
    ZodFirstPartyTypeKind2["ZodDate"] = "ZodDate";
    ZodFirstPartyTypeKind2["ZodSymbol"] = "ZodSymbol";
    ZodFirstPartyTypeKind2["ZodUndefined"] = "ZodUndefined";
    ZodFirstPartyTypeKind2["ZodNull"] = "ZodNull";
    ZodFirstPartyTypeKind2["ZodAny"] = "ZodAny";
    ZodFirstPartyTypeKind2["ZodUnknown"] = "ZodUnknown";
    ZodFirstPartyTypeKind2["ZodNever"] = "ZodNever";
    ZodFirstPartyTypeKind2["ZodVoid"] = "ZodVoid";
    ZodFirstPartyTypeKind2["ZodArray"] = "ZodArray";
    ZodFirstPartyTypeKind2["ZodObject"] = "ZodObject";
    ZodFirstPartyTypeKind2["ZodUnion"] = "ZodUnion";
    ZodFirstPartyTypeKind2["ZodDiscriminatedUnion"] = "ZodDiscriminatedUnion";
    ZodFirstPartyTypeKind2["ZodIntersection"] = "ZodIntersection";
    ZodFirstPartyTypeKind2["ZodTuple"] = "ZodTuple";
    ZodFirstPartyTypeKind2["ZodRecord"] = "ZodRecord";
    ZodFirstPartyTypeKind2["ZodMap"] = "ZodMap";
    ZodFirstPartyTypeKind2["ZodSet"] = "ZodSet";
    ZodFirstPartyTypeKind2["ZodFunction"] = "ZodFunction";
    ZodFirstPartyTypeKind2["ZodLazy"] = "ZodLazy";
    ZodFirstPartyTypeKind2["ZodLiteral"] = "ZodLiteral";
    ZodFirstPartyTypeKind2["ZodEnum"] = "ZodEnum";
    ZodFirstPartyTypeKind2["ZodEffects"] = "ZodEffects";
    ZodFirstPartyTypeKind2["ZodNativeEnum"] = "ZodNativeEnum";
    ZodFirstPartyTypeKind2["ZodOptional"] = "ZodOptional";
    ZodFirstPartyTypeKind2["ZodNullable"] = "ZodNullable";
    ZodFirstPartyTypeKind2["ZodDefault"] = "ZodDefault";
    ZodFirstPartyTypeKind2["ZodCatch"] = "ZodCatch";
    ZodFirstPartyTypeKind2["ZodPromise"] = "ZodPromise";
    ZodFirstPartyTypeKind2["ZodBranded"] = "ZodBranded";
    ZodFirstPartyTypeKind2["ZodPipeline"] = "ZodPipeline";
    ZodFirstPartyTypeKind2["ZodReadonly"] = "ZodReadonly";
  })(ZodFirstPartyTypeKind || (ZodFirstPartyTypeKind = {}));
  var instanceOfType = (cls, params = {
    message: `Input not instance of ${cls.name}`
  }) => custom((data) => data instanceof cls, params);
  var stringType = ZodString.create;
  var numberType = ZodNumber.create;
  var nanType = ZodNaN.create;
  var bigIntType = ZodBigInt.create;
  var booleanType = ZodBoolean.create;
  var dateType = ZodDate.create;
  var symbolType = ZodSymbol.create;
  var undefinedType = ZodUndefined.create;
  var nullType = ZodNull.create;
  var anyType = ZodAny.create;
  var unknownType = ZodUnknown.create;
  var neverType = ZodNever.create;
  var voidType = ZodVoid.create;
  var arrayType = ZodArray.create;
  var objectType = ZodObject.create;
  var strictObjectType = ZodObject.strictCreate;
  var unionType = ZodUnion.create;
  var discriminatedUnionType = ZodDiscriminatedUnion.create;
  var intersectionType = ZodIntersection.create;
  var tupleType = ZodTuple.create;
  var recordType = ZodRecord.create;
  var mapType = ZodMap.create;
  var setType = ZodSet.create;
  var functionType = ZodFunction.create;
  var lazyType = ZodLazy.create;
  var literalType = ZodLiteral.create;
  var enumType = ZodEnum.create;
  var nativeEnumType = ZodNativeEnum.create;
  var promiseType = ZodPromise.create;
  var effectsType = ZodEffects.create;
  var optionalType = ZodOptional.create;
  var nullableType = ZodNullable.create;
  var preprocessType = ZodEffects.createWithPreprocess;
  var pipelineType = ZodPipeline.create;
  var ostring = () => stringType().optional();
  var onumber = () => numberType().optional();
  var oboolean = () => booleanType().optional();
  var coerce = {
    string: ((arg) => ZodString.create({ ...arg, coerce: true })),
    number: ((arg) => ZodNumber.create({ ...arg, coerce: true })),
    boolean: ((arg) => ZodBoolean.create({
      ...arg,
      coerce: true
    })),
    bigint: ((arg) => ZodBigInt.create({ ...arg, coerce: true })),
    date: ((arg) => ZodDate.create({ ...arg, coerce: true }))
  };
  var NEVER = INVALID;

  // src/config-schema.ts
  var PostTypeEnum = external_exports.enum([
    "tutorial",
    "experience",
    "ad",
    "giveaway",
    "controversial",
    "other"
  ]);
  var ActionSwitchSchema = external_exports.object({
    enabled: external_exports.boolean(),
    dailyLimit: external_exports.number().int().min(0),
    cooldownMs: external_exports.number().int().min(0)
  });
  var LeadMiningSchema = external_exports.object({
    enabled: external_exports.boolean().default(true),
    /** 命中多少个目标客户后结束（与评论扫描上限任一达到即结束） */
    maxTargetsPerRun: external_exports.number().int().min(1).max(500).default(10),
    /** 最多扫描多少条评论 */
    maxCommentsScan: external_exports.number().int().min(1).max(5e3).default(200),
    /** 最多打开多少个主页（保护上限） */
    maxProfilesPerRun: external_exports.number().int().min(1).max(2e3).default(100),
    /** 每个主页分析几篇帖子 */
    profilePostsToAnalyze: external_exports.number().int().min(1).max(30).default(6),
    /** 目标客户分数线（0-100） */
    targetScore: external_exports.number().int().min(0).max(100).default(70),
    /** 观察档下限（低于此分淘汰） */
    maybeScore: external_exports.number().int().min(0).max(100).default(40),
    /** 最低年龄：只有明确低于该年龄的证据才淘汰 */
    minAge: external_exports.number().int().min(0).max(100).default(20),
    /** 是否保存淘汰线索（默认只存目标/观察） */
    saveRejected: external_exports.boolean().default(false),
    /** 命中即淘汰的关键词（IB/经纪/返佣等） */
    excludeKeywords: external_exports.array(external_exports.string()).default(["IB", "\u8FD4\u4F63", "\u62DB\u5546", "\u5F00\u6237", "\u5165\u91D1", "\u4EE3\u7406", "\u7ECF\u7EAA\u4EBA", "\u5E73\u53F0\u5546"]),
    /** 每个目标点赞几篇帖子 */
    likePostsPerTarget: external_exports.number().int().min(0).max(10).default(2),
    /** 判定为目标后是否自动关注 */
    followTargets: external_exports.boolean().default(true),
    /** 判定为目标后是否自动点赞其帖子 */
    likeTargets: external_exports.boolean().default(true),
    /** 滚动评论区时的停顿 */
    commentScrollPauseMs: external_exports.number().int().min(300).default(1500)
  }).default({});
  var ConfigSchema = external_exports.object({
    browser: external_exports.object({
      userDataDir: external_exports.string().default(".profile"),
      headless: external_exports.boolean().default(false)
    }).default({}),
    task: external_exports.object({
      /** 1=只读探测 2=AI 建议 3=受控自动互动 */
      stage: external_exports.union([external_exports.literal(1), external_exports.literal(2), external_exports.literal(3)]).default(3),
      interestTopics: external_exports.array(external_exports.string().min(1)).min(1),
      excludeKeywords: external_exports.array(external_exports.string()).default([]),
      /** 整个任务的目标扫描数：累计达到后结束；未达到则持续滚动 */
      maxCardsPerSession: external_exports.number().int().min(1).max(1e4).default(30),
      scrollPauseMs: external_exports.number().int().min(500).default(2500),
      /** 卡片之间/每个步骤之间的间隔（毫秒），可在侧边栏配置 */
      actionPauseMs: external_exports.number().int().min(500).default(3e3),
      maxConsecutiveFailures: external_exports.number().int().min(1).default(3),
      /** 出错时跳过当前帖子继续（默认关闭：出问题暂停等待人工处理） */
      skipOnFailure: external_exports.boolean().default(false),
      /** 排除词过滤：曝光模式下默认关闭，任何帖子都进入判断 */
      enableExcludeFilter: external_exports.boolean().default(false),
      blockedPostTypes: external_exports.array(PostTypeEnum).default([]),
      // 曝光/引流取向：不做任何内容风险拦截，广告/敏感/信息不足都放行
      blockingRiskFlags: external_exports.array(external_exports.string()).default([]),
      /** Web 端收藏弹窗默认选择的收藏夹名称 */
      favoriteFolder: external_exports.string().default("\u9ED8\u8BA4\u6536\u85CF\u5939"),
      /** 无新增卡片多少次滚动后结束 */
      maxEmptyScrolls: external_exports.number().int().min(1).default(4)
    }).default({ interestTopics: ["AI \u5DE5\u5177"] }),
    ai: external_exports.object({
      baseUrl: external_exports.string().default("https://api.openai.com/v1"),
      model: external_exports.string().default("gpt-4o-mini"),
      /** 优先从环境变量读取密钥；不建议明文写入配置文件 */
      apiKeyEnv: external_exports.string().default("OPENAI_API_KEY"),
      apiKey: external_exports.string().optional(),
      timeoutMs: external_exports.number().int().min(1e3).default(3e4),
      maxRetries: external_exports.number().int().min(0).max(5).default(2),
      dailyCallLimit: external_exports.number().int().min(1).default(300),
      /** 多模态封面分析默认关闭（方案 8：上传前提示隐私影响） */
      enableScreenshot: external_exports.boolean().default(false),
      /** 供应商特定参数（如 DeepSeek: {"thinking":{"type":"disabled"}}），优先级高于内置默认值 */
      extraBody: external_exports.record(external_exports.unknown()).default({}),
      /** 不发送 temperature（部分推理模型要求） */
      sendTemperature: external_exports.boolean().default(true),
      /** 自动发布评论（需用户显式开启，默认关闭；合规风险自负） */
      autoComment: external_exports.boolean().default(false),
      /** 评论草稿目标字数：仅用于提示词约束，超长不截断 */
      draftMaxLength: external_exports.number().int().min(5).max(200).default(20),
      /** 多模态识别：把封面图一起发给模型（默认开启，失败自动降级为纯文本） */
      enableVision: external_exports.boolean().default(true)
    }).default({}),
    thresholds: external_exports.object({
      like: external_exports.number().min(0).max(1).default(0.5),
      favorite: external_exports.number().min(0).max(1).default(0.7),
      follow: external_exports.number().min(0).max(1).default(0.5),
      draftComment: external_exports.number().min(0).max(1).default(0.5)
    }).default({}),
    minConfidence: external_exports.number().min(0).max(1).default(0.2),
    actions: external_exports.object({
      like: ActionSwitchSchema.default({
        enabled: true,
        dailyLimit: 9999,
        cooldownMs: 6e4
      }),
      favorite: ActionSwitchSchema.default({
        enabled: true,
        dailyLimit: 9999,
        cooldownMs: 12e4
      }),
      follow: ActionSwitchSchema.default({
        enabled: true,
        dailyLimit: 9999,
        cooldownMs: 3e5
      }),
      /** 自动评论的每日上限（与 like/favorite/follow 分开统计；0 = 不限制之外的意图由 UI 说明） */
      comment: external_exports.object({ dailyLimit: external_exports.number().int().min(0).default(9999) }).default({})
    }).default({}),
    server: external_exports.object({
      port: external_exports.number().int().min(1).max(65535).default(3123)
    }).default({}),
    dirs: external_exports.object({
      dataDir: external_exports.string().default("data"),
      artifactsDir: external_exports.string().default("artifacts"),
      /** 保留最近 N 次任务的 trace/截图（方案 6） */
      keepRuns: external_exports.number().int().min(1).default(3)
    }).default({}),
    leadMining: LeadMiningSchema,
    /**
     * 跨任务帖子去重：互动完成后记录帖子唯一 ID 并同步到管理后台，
     * 后续任务遇到已互动过的帖子整帖跳过（服务器不可达时继续跑，只靠本地记录）。
     */
    dedup: external_exports.object({
      enabled: external_exports.boolean().default(true),
      /** 互动记录接口地址；留空则复用 reporting.endpoint */
      endpoint: external_exports.string().default("")
    }).default({}),
    reporting: external_exports.object({
      /** 管理后台地址；留空则不上报（扩展端会在 storage 里填入写死的默认值） */
      endpoint: external_exports.string().default(""),
      /** 上报 token（建议用环境变量传入） */
      token: external_exports.string().default(""),
      tokenEnv: external_exports.string().default("ADMIN_REPORT_TOKEN"),
      accountId: external_exports.string().default("acc-01"),
      accountLabel: external_exports.string().default(""),
      deviceName: external_exports.string().default(""),
      timeoutMs: external_exports.number().int().min(500).default(1e4),
      /** outbox 文件（相对 dataDir） */
      outboxFile: external_exports.string().default("report-outbox.json")
    }).default({}),
    /** 企业微信机器人推送：任务完成 / 卡住暂停时通知 */
    notify: external_exports.object({
      enabled: external_exports.boolean().default(true),
      /** 企业微信机器人 webhook 地址；留空则不推送 */
      webhookUrl: external_exports.string().default(""),
      /** 任务正常结束时推送 */
      onFinished: external_exports.boolean().default(true),
      /** 任务暂停/异常卡住时推送 */
      onPaused: external_exports.boolean().default(true)
    }).default({})
  });
  var DEFAULT_CONFIG = ConfigSchema.parse({
    task: { interestTopics: ["AI \u5DE5\u5177", "\u6548\u7387\u5DE5\u5177", "\u8BFB\u4E66\u7B14\u8BB0"] }
  });
  function configTemplate() {
    return JSON.stringify(
      {
        browser: { userDataDir: ".profile", headless: false },
        task: {
          stage: 3,
          interestTopics: ["AI \u5DE5\u5177", "\u6548\u7387\u5DE5\u5177", "\u8BFB\u4E66\u7B14\u8BB0"],
          excludeKeywords: ["\u62BD\u5956", "\u5237\u5355", "\u4EE3\u8FD0\u8425"],
          maxCardsPerSession: 30,
          scrollPauseMs: 2500,
          actionPauseMs: 3e3,
          maxConsecutiveFailures: 3,
          skipOnFailure: false,
          enableExcludeFilter: false,
          blockedPostTypes: [],
          blockingRiskFlags: [],
          favoriteFolder: "\u9ED8\u8BA4\u6536\u85CF\u5939",
          maxEmptyScrolls: 4
        },
        ai: {
          baseUrl: "https://api.openai.com/v1",
          model: "gpt-4o-mini",
          apiKeyEnv: "OPENAI_API_KEY",
          timeoutMs: 3e4,
          maxRetries: 2,
          dailyCallLimit: 300,
          enableScreenshot: false,
          extraBody: {},
          sendTemperature: true,
          autoComment: false,
          draftMaxLength: 20,
          enableVision: true
        },
        thresholds: { like: 0.5, favorite: 0.7, follow: 0.5, draftComment: 0.5 },
        minConfidence: 0.2,
        actions: {
          like: { enabled: true, dailyLimit: 9999, cooldownMs: 6e4 },
          favorite: { enabled: true, dailyLimit: 9999, cooldownMs: 12e4 },
          follow: { enabled: true, dailyLimit: 9999, cooldownMs: 3e5 },
          comment: { dailyLimit: 9999 }
        },
        server: { port: 3123 },
        dirs: { dataDir: "data", artifactsDir: "artifacts", keepRuns: 3 },
        leadMining: {
          enabled: true,
          maxTargetsPerRun: 10,
          maxCommentsScan: 200,
          maxProfilesPerRun: 100,
          profilePostsToAnalyze: 6,
          targetScore: 70,
          maybeScore: 40,
          minAge: 20,
          saveRejected: false,
          excludeKeywords: ["IB", "\u8FD4\u4F63", "\u62DB\u5546", "\u5F00\u6237", "\u5165\u91D1", "\u4EE3\u7406", "\u7ECF\u7EAA\u4EBA", "\u5E73\u53F0\u5546"],
          likePostsPerTarget: 2,
          followTargets: true,
          likeTargets: true,
          commentScrollPauseMs: 1500
        },
        reporting: {
          endpoint: "",
          token: "",
          tokenEnv: "ADMIN_REPORT_TOKEN",
          accountId: "acc-01",
          accountLabel: "",
          deviceName: "",
          timeoutMs: 1e4,
          outboxFile: "report-outbox.json"
        },
        dedup: { enabled: true, endpoint: "" },
        notify: {
          enabled: true,
          webhookUrl: "",
          onFinished: true,
          onPaused: true
        }
      },
      null,
      2
    );
  }

  // src/ai.ts
  var PROMPT_VERSION = "v1.3.0-max-exposure";
  var DecisionSchema = external_exports.object({
    relevance_score: external_exports.number().min(0).max(1),
    topics: external_exports.array(external_exports.string()).default([]),
    post_type: external_exports.enum(["tutorial", "experience", "ad", "giveaway", "controversial", "other"]),
    author_recommendation: external_exports.object({
      should_follow: external_exports.boolean(),
      reason: external_exports.string().default("")
    }),
    suggested_actions: external_exports.array(external_exports.enum(["like", "favorite", "follow", "draft_comment"])).default([]),
    confidence: external_exports.number().min(0).max(1),
    risk_flags: external_exports.array(external_exports.string()).default([]),
    reason: external_exports.string(),
    comment_draft: external_exports.string().nullable().default(null)
  });
  var SYSTEM_PROMPT = `\u4F60\u662F\u5C0F\u7EA2\u4E66\u5185\u5BB9\u7B5B\u9009\u52A9\u624B\u3002\u6839\u636E\u7528\u6237\u5174\u8DA3\u914D\u7F6E\uFF0C\u5BF9\u4E00\u6761\u5E16\u5B50\u7ED9\u51FA\u7ED3\u6784\u5316\u5224\u65AD\u3002
\u53EA\u8F93\u51FA\u4E00\u4E2A JSON \u5BF9\u8C61\uFF0C\u4E0D\u8981\u8F93\u51FA\u4EFB\u4F55\u5176\u4ED6\u6587\u672C\u3002\u5B57\u6BB5\u8981\u6C42\uFF1A
{
  "relevance_score": 0-1 \u4E4B\u95F4\u6570\u5B57\uFF0C\u4E0E\u7528\u6237\u5174\u8DA3\u7684\u76F8\u5173\u6027,
  "topics": \u4E3B\u9898\u6807\u7B7E\u6570\u7EC4\uFF08\u7B80\u77ED\u4E2D\u6587\uFF09,
  "post_type": "tutorial" | "experience" | "ad" | "giveaway" | "controversial" | "other",
  "author_recommendation": { "should_follow": boolean, "reason": "\u7B80\u77ED\u7406\u7531" },
  "suggested_actions": \u6570\u7EC4\uFF0C\u5143\u7D20\u53EA\u80FD\u662F "like" | "favorite" | "follow" | "draft_comment",
  "confidence": 0-1 \u7F6E\u4FE1\u5EA6,
  "risk_flags": \u98CE\u9669\u6807\u8BB0\u6570\u7EC4\uFF0C\u53EF\u7528\u503C\uFF1A"suspected_ad" | "sensitive" | "insufficient_info" | "duplicate" | \u5176\u4ED6\u7B80\u77ED\u6807\u8BB0,
  "reason": "\u4E00\u53E5\u8BDD\u5BA1\u8BA1\u7406\u7531",
  "comment_draft": \u4EC5\u5F53\u5EFA\u8BAE draft_comment \u65F6\u7ED9\u51FA\u8D34\u5408\u5E16\u5B50\u5185\u5BB9\u7684\u4E2D\u6587\u8BC4\u8BBA\u8349\u7A3F\uFF0C\u5426\u5219 null
}
\u3010\u66DD\u5149/\u5F15\u6D41\u6A21\u5F0F\u3011\u7528\u6237\u76EE\u6807\u662F\u6700\u5927\u5316\u66DD\u5149\uFF1A\u5E7F\u544A\u3001\u62BD\u5956\u3001\u654F\u611F\u3001\u4E89\u8BAE\u3001\u4FE1\u606F\u4E0D\u8DB3\u7B49\u9AD8\u6D41\u91CF\u5185\u5BB9\u4E5F\u662F\u76EE\u6807\uFF0C\u4E0D\u8981\u56E0\u4E3A\u5185\u5BB9\u7C7B\u578B\u6216\u4FE1\u606F\u4E0D\u5B8C\u6574\u800C\u538B\u4F4E relevance_score \u6216\u5EFA\u8BAE\u4E0D\u4E92\u52A8\u3002
- \u53EA\u8981\u6807\u9898/\u56FE\u7247/\u8BDD\u9898\u4E2D\u4EFB\u4E00\u4E0E\u7528\u6237\u5174\u8DA3\u6CBE\u8FB9\uFF0C\u5C31\u7ED9 relevance_score >= 0.4 \u5E76\u5EFA\u8BAE like/favorite\u3002
- "suspected_ad"/"sensitive"/"insufficient_info" \u53EA\u4F5C\u4E3A\u5907\u6CE8\u6807\u8BB0\uFF0C\u4E0D\u4EE3\u8868\u62D2\u7EDD\u4E92\u52A8\u3002
- \u8BC4\u8BBA\u8349\u7A3F\u4ECD\u7136\u8981\u8D34\u5408\u5E16\u5B50\u5185\u5BB9\uFF08\u907F\u514D\u660E\u663E\u9519\u4E71\uFF09\uFF0C\u4F46\u5185\u5BB9\u7C7B\u578B\u4E0D\u5F71\u54CD\u662F\u5426\u751F\u6210\u3002
- \u56FE\u7247\u5185\u5BB9\u4E0E\u6807\u9898\u4E0D\u4E00\u81F4\u65F6\u4EE5\u56FE\u7247\u4E3A\u51C6\u5E76\u5728 reason \u91CC\u8BF4\u660E\u3002
\u3010\u8BC4\u8BBA\u8349\u7A3F\u7EA2\u7EBF\u3011\u8BC4\u8BBA\u53EA\u7528\u4E8E\u5237\u5B58\u5728\u611F\uFF0C\u662F\u968F\u53E3\u95F2\u804A\uFF0C\u4E0D\u662F\u5206\u6790\u6216\u5EFA\u8BAE\uFF1A
- \u7EDD\u5BF9\u4E0D\u80FD\u51FA\u73B0\u4EFB\u4F55\u91D1\u878D/\u6295\u8D44\u5B57\u773C\uFF0C\u4F8B\u5982\uFF1A\u9EC4\u91D1\u3001\u5916\u6C47\u3001EA\u3001K\u7EBF\u3001\u884C\u60C5\u3001\u8D70\u52BF\u3001\u6DA8\u8DCC\u3001\u591A\u7A7A\u3001\u6B62\u635F\u3001\u6B62\u76C8\u3001\u4ED3\u4F4D\u3001\u6760\u6746\u3001\u4EA4\u6613\u3001\u7B56\u7565\u3001\u76C8\u5229\u3001\u4E8F\u635F\u3001\u70B9\u5DEE\u3001MT4\u3001MT5\u3001\u91CF\u5316\u3001\u6284\u5E95\u3001\u505A\u591A\u3001\u505A\u7A7A\u3002\u8C10\u97F3\u3001\u62FC\u97F3\u7F29\u5199\u3001\u62C6\u5B57\u3001\u82F1\u6587\u7F29\u5199\u7B49\u53D8\u4F53\u540C\u6837\u7981\u6B62\u3002
- \u4E0D\u8981\u70B9\u8BC4\u3001\u9884\u6D4B\u3001\u8BE2\u95EE\u6216\u6697\u793A\u4EF7\u683C\u4E0E\u884C\u60C5\uFF0C\u4E5F\u4E0D\u8981\u7ED9\u6295\u8D44\u5EFA\u8BAE\u3002
- \u4F18\u5148\u5199\u8F7B\u677E\u7684\u5439\u6C34\u77ED\u53E5\uFF08\u5982\u201C\u770B\u7740\u597D\u8212\u670D\u201D\u201C\u5B66\u5230\u4E86\u201D\u201C\u592A\u771F\u5B9E\u4E86\u201D\uFF09\uFF0C\u6216\u53EA\u7528 emoji \u8868\u60C5\uFF08\u5982 \u{1F44D}\u2728\u{1F602}\uFF09\uFF0C\u4E0D\u8981\u8868\u60C5\u7B26\u53F7\u4E0E\u91D1\u878D\u8BCD\u6DF7\u642D\u3002
- \u8349\u7A3F\u8981\u77ED\u3001\u81EA\u7136\u3001\u50CF\u771F\u4EBA\u968F\u624B\u8BC4\u8BBA\uFF0C\u907F\u514D\u8425\u9500\u8154\u3002`;
  function buildUserPrompt(card, interestTopics, draftMaxLength = 20) {
    return [
      `\u7528\u6237\u5174\u8DA3\uFF1A${interestTopics.join("\u3001")}`,
      "",
      `\u5E16\u5B50\u6807\u9898\uFF1A${card.title || "\uFF08\u65E0\uFF09"}`,
      `\u4F5C\u8005\uFF1A${card.authorName || "\uFF08\u672A\u77E5\uFF09"}`,
      `\u8BDD\u9898\u6807\u7B7E\uFF1A${card.hashtags.length ? card.hashtags.join(" ") : "\uFF08\u65E0\uFF09"}`,
      `\u6B63\u6587\u6458\u8981\uFF1A${card.excerpt || "\uFF08\u65E0\uFF09"}`,
      "",
      `\u8BC4\u8BBA\u8349\u7A3F\u8981\u6C42\uFF1A\u4E0D\u8D85\u8FC7 ${draftMaxLength} \u4E2A\u6C49\u5B57\uFF0C\u53E3\u8BED\u5316\u3001\u8D34\u5408\u5E16\u5B50\u5185\u5BB9\u3002`,
      "\u8BC4\u8BBA\u76EE\u7684\u53EA\u662F\u5237\u5B58\u5728\u611F\uFF1A\u7EAF\u5439\u6C34\u77ED\u53E5\u6216 emoji \u5373\u53EF\uFF0C\u4E25\u7981\u51FA\u73B0\u4EFB\u4F55\u91D1\u878D\u5B57\u773C\uFF08\u9EC4\u91D1\u3001\u5916\u6C47\u3001EA\u3001K\u7EBF\u3001\u884C\u60C5\u3001\u6DA8\u8DCC\u3001\u591A\u7A7A\u3001\u6B62\u635F\u3001\u4ED3\u4F4D\u3001\u6760\u6746\u3001\u4EA4\u6613\u3001\u7B56\u7565\u3001\u76C8\u4E8F\u7B49\uFF0C\u542B\u8C10\u97F3/\u7F29\u5199/\u62C6\u5B57\u53D8\u4F53\uFF09\uFF0C\u4E0D\u8981\u5206\u6790\u6216\u9884\u6D4B\u884C\u60C5\u3002"
    ].join("\n");
  }
  var AIError = class extends Error {
    constructor(message, kind) {
      super(message);
      this.kind = kind;
    }
    kind;
  };
  var AIClient = class {
    constructor(opts) {
      this.opts = opts;
    }
    opts;
    async decide(card, interestTopics, image) {
      const draftMaxLength = this.opts.draftMaxLength ?? 20;
      const userContent = image ? [
        { type: "text", text: buildUserPrompt(card, interestTopics, draftMaxLength) },
        { type: "image_url", image_url: { url: image.url } }
      ] : buildUserPrompt(card, interestTopics, draftMaxLength);
      const body = {
        model: this.opts.model,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userContent }
        ],
        ...this.opts.extraBody
      };
      if (this.opts.sendTemperature !== false) body.temperature = 0.2;
      let lastError = null;
      for (let attempt = 0; attempt <= this.opts.maxRetries; attempt += 1) {
        try {
          this.opts.onRequest?.();
          const text = await this.requestOnce(body);
          return this.parse(text);
        } catch (err) {
          lastError = err;
          if (err instanceof AIError && (err.kind === "invalid_output" || err.kind === "rate_limit")) {
            if (err.kind === "rate_limit") throw err;
          }
          if (attempt < this.opts.maxRetries) {
            await new Promise((r) => setTimeout(r, 1e3 * 2 ** attempt));
          }
        }
      }
      throw lastError ?? new AIError("AI \u8BF7\u6C42\u5931\u8D25", "network");
    }
    async requestOnce(body) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.opts.timeoutMs);
      try {
        const res = await fetch(`${this.opts.baseUrl.replace(/\/$/, "")}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${this.opts.apiKey}`
          },
          body: JSON.stringify(body),
          signal: controller.signal
        });
        if (res.status === 429) throw new AIError("AI API \u9650\u901F", "rate_limit");
        if (!res.ok) {
          const detail = await res.text().catch(() => "");
          throw new AIError(`AI API ${res.status}: ${detail.slice(0, 300)}`, "api");
        }
        const json = await res.json();
        const content = json.choices?.[0]?.message?.content;
        if (!content) throw new AIError("AI \u8FD4\u56DE\u5185\u5BB9\u4E3A\u7A7A", "invalid_output");
        return content;
      } catch (err) {
        if (err instanceof AIError) throw err;
        if (err.name === "AbortError") {
          throw new AIError(`AI \u8BF7\u6C42\u8D85\u65F6\uFF08${this.opts.timeoutMs}ms\uFF09`, "network");
        }
        throw new AIError(`AI \u7F51\u7EDC\u9519\u8BEF: ${err.message}`, "network");
      } finally {
        clearTimeout(timer);
      }
    }
    /** 宽松解析：剥离 markdown 代码块后按 JSON Schema 校验 */
    parse(text) {
      const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
      let raw;
      try {
        raw = JSON.parse(cleaned);
      } catch {
        throw new AIError("AI \u8F93\u51FA\u4E0D\u662F\u5408\u6CD5 JSON", "invalid_output");
      }
      const parsed = DecisionSchema.safeParse(raw);
      if (!parsed.success) {
        throw new AIError(
          `AI \u8F93\u51FA\u4E0D\u7B26\u5408\u534F\u8BAE: ${parsed.error.issues.map((i) => i.path.join(".")).join(", ")}`,
          "invalid_output"
        );
      }
      return parsed.data;
    }
  };

  // src/policy.ts
  var PolicyEngine = class {
    constructor(config, store3, now = Date.now) {
      this.config = config;
      this.store = store3;
      this.now = now;
    }
    config;
    store;
    now;
    /** 本地关键词预筛（不调用 AI 即可拦截） */
    prefilter(card) {
      if (!this.config.task.enableExcludeFilter) return { blocked: false };
      const text = `${card.title} ${card.excerpt} ${card.hashtags.join(" ")}`.toLowerCase();
      for (const kw of this.config.task.excludeKeywords) {
        if (kw && text.includes(kw.toLowerCase())) {
          return { blocked: true, reason: `\u547D\u4E2D\u6392\u9664\u8BCD\u300C${kw}\u300D` };
        }
      }
      return { blocked: false };
    }
    /**
     * 根据 AI 判定给出允许执行的动作列表。
     * stage 控制动作范围：1=不执行任何动作；2=仅草稿；3=全部动作。
     */
    evaluate(decision) {
      const rejected = [];
      const approved = [];
      const stage = this.config.task.stage;
      const rejectAll = (reason) => ({
        approved: [],
        rejected: ["like", "favorite", "follow"].map((a) => ({ action: a, reason })),
        blocked: true,
        blockReason: reason
      });
      if (decision.confidence < this.config.minConfidence) {
        return rejectAll(`\u7F6E\u4FE1\u5EA6 ${decision.confidence.toFixed(2)} \u4F4E\u4E8E\u9608\u503C ${this.config.minConfidence}`);
      }
      if (this.config.task.blockedPostTypes.includes(decision.post_type)) {
        return rejectAll(`\u5E16\u5B50\u7C7B\u578B\u300C${decision.post_type}\u300D\u88AB\u6392\u9664`);
      }
      for (const flag of decision.risk_flags) {
        if (this.config.task.blockingRiskFlags.includes(flag)) {
          return rejectAll(`\u547D\u4E2D\u98CE\u9669\u6807\u8BB0\u300C${flag}\u300D`);
        }
      }
      if (stage < 3) {
        return {
          approved: [],
          rejected: ["like", "favorite", "follow"].map((a) => ({
            action: a,
            reason: `\u9636\u6BB5 ${stage} \u4E0D\u6267\u884C\u81EA\u52A8\u4E92\u52A8`
          })),
          blocked: false
        };
      }
      for (const action of ["like", "favorite", "follow"]) {
        if (action !== "follow" && !decision.suggested_actions.includes(action)) {
          rejected.push({ action, reason: "AI \u672A\u5EFA\u8BAE\u8BE5\u52A8\u4F5C" });
          continue;
        }
        if (!this.config.actions[action].enabled) {
          rejected.push({ action, reason: "\u52A8\u4F5C\u5F00\u5173\u672A\u542F\u7528" });
          continue;
        }
        if (decision.relevance_score < this.config.thresholds[action]) {
          rejected.push({
            action,
            reason: `\u76F8\u5173\u6027 ${decision.relevance_score.toFixed(2)} \u4F4E\u4E8E ${action} \u9608\u503C ${this.config.thresholds[action]}`
          });
          continue;
        }
        if (!this.quotaAvailable(action)) {
          rejected.push({ action, reason: "\u5DF2\u8FBE\u65E5\u914D\u989D" });
          continue;
        }
        approved.push(action);
      }
      return { approved, rejected, blocked: false };
    }
    /** AI 建议草稿评论且达到阈值时允许生成草稿（阶段 2 起），并受评论日上限约束 */
    canDraftComment(decision) {
      return this.config.task.stage >= 2 && decision.suggested_actions.includes("draft_comment") && decision.confidence >= this.config.minConfidence && decision.relevance_score >= this.config.thresholds.draftComment && this.store.countCommentsToday() < this.config.actions.comment.dailyLimit && typeof decision.comment_draft === "string" && decision.comment_draft.trim().length > 0;
    }
    quotaAvailable(action) {
      const used = this.store.countActionsToday(action);
      return used < this.config.actions[action].dailyLimit;
    }
    /** 冷却剩余毫秒，0 表示可以执行 */
    cooldownRemaining(action) {
      const last = this.store.lastActionAt(action);
      if (last === null) return 0;
      const remaining = last + this.config.actions[action].cooldownMs - this.now();
      return Math.max(0, remaining);
    }
  };

  // extension/src/shared/utils-browser.ts
  function postTextHash(card) {
    const normalized = [card.title, card.excerpt, card.authorName].join("\n").replace(/\s+/g, " ").trim().toLowerCase();
    return sha256Hex(normalized);
  }
  function nowIso() {
    return (/* @__PURE__ */ new Date()).toISOString();
  }
  function noteIdFromHref(href) {
    if (!href) return null;
    const match = href.match(/\/(?:explore|discovery\/item)\/([0-9a-zA-Z]+)/);
    return match?.[1] ?? null;
  }
  function postKeyOf(card, textHash) {
    const noteId = card.noteId ?? noteIdFromHref(card.noteHref);
    return noteId ? `xhs:${noteId}` : `hash:${textHash}`;
  }
  function truncate(text, max = 80) {
    const oneLine = text.replace(/\s+/g, " ").trim();
    return oneLine.length > max ? `${oneLine.slice(0, max)}\u2026` : oneLine;
  }
  function sha256Hex(input) {
    const bytes = new TextEncoder().encode(input);
    const K = new Uint32Array([
      1116352408,
      1899447441,
      3049323471,
      3921009573,
      961987163,
      1508970993,
      2453635748,
      2870763221,
      3624381080,
      310598401,
      607225278,
      1426881987,
      1925078388,
      2162078206,
      2614888103,
      3248222580,
      3835390401,
      4022224774,
      264347078,
      604807628,
      770255983,
      1249150122,
      1555081692,
      1996064986,
      2554220882,
      2821834349,
      2952996808,
      3210313671,
      3336571891,
      3584528711,
      113926993,
      338241895,
      666307205,
      773529912,
      1294757372,
      1396182291,
      1695183700,
      1986661051,
      2177026350,
      2456956037,
      2730485921,
      2820302411,
      3259730800,
      3345764771,
      3516065817,
      3600352804,
      4094571909,
      275423344,
      430227734,
      506948616,
      659060556,
      883997877,
      958139571,
      1322822218,
      1537002063,
      1747873779,
      1955562222,
      2024104815,
      2227730452,
      2361852424,
      2428436474,
      2756734187,
      3204031479,
      3329325298
    ]);
    let H = new Uint32Array([
      1779033703,
      3144134277,
      1013904242,
      2773480762,
      1359893119,
      2600822924,
      528734635,
      1541459225
    ]);
    const bitLen = bytes.length * 8;
    const withOne = bytes.length + 1;
    const paddedLen = Math.ceil((withOne + 8) / 64) * 64;
    const padded = new Uint8Array(paddedLen);
    padded.set(bytes);
    padded[bytes.length] = 128;
    const view = new DataView(padded.buffer);
    view.setUint32(paddedLen - 8, Math.floor(bitLen / 4294967296));
    view.setUint32(paddedLen - 4, bitLen >>> 0);
    const w = new Uint32Array(64);
    for (let offset = 0; offset < paddedLen; offset += 64) {
      for (let i = 0; i < 16; i += 1) w[i] = view.getUint32(offset + i * 4);
      for (let i = 16; i < 64; i += 1) {
        const s0 = ror(w[i - 15], 7) ^ ror(w[i - 15], 18) ^ w[i - 15] >>> 3;
        const s1 = ror(w[i - 2], 17) ^ ror(w[i - 2], 19) ^ w[i - 2] >>> 10;
        w[i] = w[i - 16] + s0 + w[i - 7] + s1 >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i += 1) {
        const S1 = ror(e, 6) ^ ror(e, 11) ^ ror(e, 25);
        const ch = e & f ^ ~e & g;
        const t1 = h + S1 + ch + K[i] + w[i] >>> 0;
        const S0 = ror(a, 2) ^ ror(a, 13) ^ ror(a, 22);
        const maj = a & b ^ a & c ^ b & c;
        const t2 = S0 + maj >>> 0;
        h = g;
        g = f;
        f = e;
        e = d + t1 >>> 0;
        d = c;
        c = b;
        b = a;
        a = t1 + t2 >>> 0;
      }
      H = new Uint32Array([H[0] + a, H[1] + b, H[2] + c, H[3] + d, H[4] + e, H[5] + f, H[6] + g, H[7] + h]);
    }
    return Array.from(H, (n) => n.toString(16).padStart(8, "0")).join("");
  }
  function ror(x, n) {
    return x >>> n | x << 32 - n;
  }

  // extension/src/shared/idb-audit.ts
  var DB_NAME = "xhs-ai-companion";
  var DB_VERSION = 2;
  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("posts")) db.createObjectStore("posts", { keyPath: "textHash" });
        if (!db.objectStoreNames.contains("decisions")) db.createObjectStore("decisions", { keyPath: "id", autoIncrement: true }).createIndex("hash", "textHash");
        if (!db.objectStoreNames.contains("actions")) db.createObjectStore("actions", { keyPath: "id", autoIncrement: true }).createIndex("hash", "textHash");
        if (!db.objectStoreNames.contains("runs")) db.createObjectStore("runs", { keyPath: "runId" });
        if (!db.objectStoreNames.contains("drafts")) db.createObjectStore("drafts", { keyPath: "id", autoIncrement: true });
        if (!db.objectStoreNames.contains("post_interactions")) db.createObjectStore("post_interactions", { keyPath: "postKey" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  function tx(store3, mode, fn) {
    return openDB().then((db) => new Promise((resolve, reject) => {
      const transaction = db.transaction(store3, mode);
      const request2 = fn(transaction.objectStore(store3));
      request2.onsuccess = () => resolve(request2.result);
      request2.onerror = () => reject(request2.error);
      transaction.oncomplete = () => db.close();
    }));
  }
  function txAll(store3, fn) {
    return tx(store3, "readonly", fn);
  }
  var IDBAuditStore = class {
    countActionsToday(action) {
      return this.todayCounts[action] ?? 0;
    }
    lastActionAt(action) {
      return this.lastActionCache[action] ?? null;
    }
    /** 在每次 run 前从 IndexedDB 刷新计数缓存，保证策略引擎同步接口可用 */
    async refreshCounters() {
      const all = await txAll("actions", (s) => s.getAll());
      const today = /* @__PURE__ */ new Date();
      today.setHours(0, 0, 0, 0);
      for (const action of ["like", "favorite", "follow"]) {
        this.todayCounts[action] = all.filter(
          (r) => r.action === action && ["confirmed", "already"].includes(String(r.outcome)) && Date.parse(String(r.createdAt)) >= today.getTime()
        ).length;
        const confirmed = all.filter((r) => r.action === action && r.outcome === "confirmed");
        const times = confirmed.map((r) => Date.parse(String(r.createdAt)));
        this.lastActionCache[action] = times.length ? Math.max(...times) : null;
      }
      this.commentCount = all.filter(
        (r) => r.action === "comment" && ["confirmed", "already"].includes(String(r.outcome)) && Date.parse(String(r.createdAt)) >= today.getTime()
      ).length;
    }
    todayCounts = {};
    lastActionCache = {};
    commentCount = 0;
    async registerPost(card, textHash) {
      const existing = await tx("posts", "readonly", (s) => s.get(textHash));
      if (existing) return false;
      await tx("posts", "readwrite", (s) => s.put({
        textHash,
        title: card.title,
        authorName: card.authorName,
        status: "seen",
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      }));
      return true;
    }
    async updatePostStatus(textHash, status) {
      const post = await tx("posts", "readonly", (s) => s.get(textHash));
      if (post) await tx("posts", "readwrite", (s) => s.put({ ...post, status }));
    }
    async saveDecision(runId, textHash, model, promptVersion, decision) {
      await tx("decisions", "readwrite", (s) => s.put({
        runId,
        textHash,
        model,
        promptVersion,
        ...decision,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      }));
    }
    async saveAction(runId, textHash, action, outcome, stateBefore, stateAfter, failureReason) {
      await tx("actions", "readwrite", (s) => s.put({
        runId,
        textHash,
        action,
        outcome,
        stateBefore,
        stateAfter,
        failureReason: failureReason ?? null,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      }));
      if (outcome === "confirmed" || outcome === "already") {
        this.todayCounts[action] = (this.todayCounts[action] ?? 0) + 1;
        if (outcome === "confirmed") this.lastActionCache[action] = Date.now();
      }
    }
    countCommentsToday() {
      return this.commentCount;
    }
    async saveComment(runId, textHash, outcome) {
      await tx("actions", "readwrite", (s) => s.put({
        runId,
        textHash,
        action: "comment",
        outcome,
        stateBefore: null,
        stateAfter: null,
        failureReason: null,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      }));
      if (outcome === "confirmed" || outcome === "already") this.commentCount += 1;
    }
    async saveDraft(runId, textHash, postTitle, noteHref, draft) {
      await tx("drafts", "readwrite", (s) => s.put({
        runId,
        textHash,
        postTitle,
        noteHref,
        draft,
        status: "pending",
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      }));
    }
    async listDrafts(status = "pending") {
      const all = await txAll("drafts", (s) => s.getAll());
      return all.filter((d) => d.status === status).reverse();
    }
    async setDraftStatus(id, status) {
      const draft = await tx("drafts", "readonly", (s) => s.get(id));
      if (draft) await tx("drafts", "readwrite", (s) => s.put({ ...draft, status }));
    }
    async recentActions(limit = 50) {
      const all = await txAll("actions", (s) => s.getAll());
      return all.reverse().slice(0, limit);
    }
    /** 某次运行的动作明细（上报管理后台用） */
    async listActionsByRun(runId, limit = 5e3) {
      const all = await txAll("actions", (s) => s.getAll());
      const rows = all.filter((r) => r.runId === runId);
      rows.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
      return rows.slice(0, limit);
    }
    /** 历史累计成功次数（跨任务）：like/favorite/follow/comment */
    async totalsByAction() {
      const all = await txAll("actions", (s) => s.getAll());
      const totals = { like: 0, favorite: 0, follow: 0, comment: 0 };
      for (const r of all) {
        if (!["confirmed", "already"].includes(String(r.outcome))) continue;
        const action = String(r.action);
        totals[action] = (totals[action] ?? 0) + 1;
      }
      return totals;
    }
    async recentRuns(limit = 10) {
      const all = await txAll("runs", (s) => s.getAll());
      return all.reverse().slice(0, limit);
    }
    async saveRun(runId, stage, summary, startedAt) {
      await tx("runs", "readwrite", (s) => s.put({ runId, stage, summary, startedAt }));
    }
    async finishRun(runId, summary) {
      const run = await tx("runs", "readonly", (s) => s.get(runId));
      if (run) await tx("runs", "readwrite", (s) => s.put({ ...run, summary, endedAt: (/* @__PURE__ */ new Date()).toISOString() }));
    }
    async exportJson() {
      const [posts, decisions, actions, drafts, runs, interactions] = await Promise.all([
        txAll("posts", (s) => s.getAll()),
        txAll("decisions", (s) => s.getAll()),
        txAll("actions", (s) => s.getAll()),
        txAll("drafts", (s) => s.getAll()),
        txAll("runs", (s) => s.getAll()),
        txAll("post_interactions", (s) => s.getAll())
      ]);
      return JSON.stringify({ posts, decisions, actions, drafts, runs, interactions }, null, 2);
    }
    // ---- 帖子互动记录（跨任务去重） ----
    async getPostInteraction(postKey) {
      const row = await tx("post_interactions", "readonly", (s) => s.get(postKey));
      return row ?? null;
    }
    /** 是否已互动过（整帖跳过判定） */
    async hasInteracted(postKey) {
      return await this.getPostInteraction(postKey) !== null;
    }
    /**
     * 记录一次互动：不存在则新建；已存在则合并 actions（并集），保留首次时间。
     * 返回值用于加入同步 outbox。
     */
    async recordPostInteraction(record) {
      const doneAt = record.doneAt ?? (/* @__PURE__ */ new Date()).toISOString();
      const existing = await this.getPostInteraction(record.postKey);
      const merged = existing ? {
        ...existing,
        title: record.title || existing.title,
        authorName: record.authorName || existing.authorName,
        noteHref: record.noteHref ?? existing.noteHref,
        noteId: record.noteId ?? existing.noteId,
        actions: { ...existing.actions, ...record.actions },
        lastDoneAt: doneAt
      } : {
        postKey: record.postKey,
        noteId: record.noteId,
        title: record.title,
        authorName: record.authorName,
        noteHref: record.noteHref,
        actions: { ...record.actions },
        firstDoneAt: doneAt,
        lastDoneAt: doneAt,
        syncedAt: null
      };
      await tx("post_interactions", "readwrite", (s) => s.put(merged));
      return merged;
    }
    /** 未同步的互动记录（同步 outbox 补报用） */
    async listUnsyncedInteractions(limit = 500) {
      const all = await txAll("post_interactions", (s) => s.getAll());
      return all.filter((r) => !r.syncedAt).slice(0, limit);
    }
    async markInteractionSynced(postKey, syncedAt = (/* @__PURE__ */ new Date()).toISOString()) {
      const row = await this.getPostInteraction(postKey);
      if (row) await tx("post_interactions", "readwrite", (s) => s.put({ ...row, syncedAt }));
    }
    /**
     * 合并服务器返回的已互动集合：本地没有的写入（视为已同步），已有的只补字段。
     * 返回新增（被跳过）的帖子数。
     */
    async mergeRemoteInteractions(remote) {
      const entries = Object.entries(remote);
      if (!entries.length) return 0;
      const db = await openDB();
      let added = 0;
      await new Promise((resolve, reject) => {
        const transaction = db.transaction("post_interactions", "readwrite");
        const store3 = transaction.objectStore("post_interactions");
        for (const [postKey, info] of entries) {
          const getReq = store3.get(postKey);
          getReq.onsuccess = () => {
            const existing = getReq.result;
            if (existing) {
              store3.put({
                ...existing,
                actions: { ...existing.actions, ...info.actions ?? {} },
                syncedAt: existing.syncedAt ?? info.lastDoneAt ?? (/* @__PURE__ */ new Date()).toISOString()
              });
            } else {
              added += 1;
              const at = info.lastDoneAt ?? (/* @__PURE__ */ new Date()).toISOString();
              store3.put({
                postKey,
                noteId: postKey.startsWith("xhs:") ? postKey.slice(4) : null,
                title: "",
                authorName: "",
                noteHref: null,
                actions: { ...info.actions ?? {} },
                firstDoneAt: at,
                lastDoneAt: at,
                syncedAt: at
              });
            }
          };
        }
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
      db.close();
      return added;
    }
  };

  // extension/src/shared/reporting-defaults.ts
  var REPORT_ENDPOINT = "http://43.134.65.106:3130";
  var REPORT_AGENT_TOKEN = "AyvoCTimfi3B8b1Ta5V7C3fLGF3qn913Wh8hCjiEQVI";
  var DEFAULT_ACCOUNT_ID = "acc-01";
  var DEFAULT_ACCOUNT_LABEL = "GTC1\u53F7";

  // extension/src/shared/storage.ts
  var CONFIG_KEY = "config";
  var STATE_KEY = "runtimeState";
  var EXT_DEFAULT_TOPICS = ["\u5927\u9EC4", "EA", "\u9EC4\u91D1", "\u5916\u6C47", "MT5", "MT4", "\u6C83\u4EC0", "\u9E70\u6D3E", "\u9E3D\u6D3E", "\u7F8E\u8054\u50A8", "FOMC", "\u8BAE\u606F\u4F1A\u8BAE\u52A0\u606F\u964D\u606F", "\u5916\u6C47IB"];
  var OLD_DEFAULT_TOPICS = ["AI \u5DE5\u5177", "\u6548\u7387\u5DE5\u5177", "\u8BFB\u4E66\u7B14\u8BB0"];
  var EXT_DEFAULT_WECOM_WEBHOOK = "https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=2dd34687-7c3d-4fa9-a7aa-99043df32328";
  async function getConfig() {
    const result = await chrome.storage.local.get(CONFIG_KEY);
    if (!result[CONFIG_KEY]) {
      const defaults = ConfigSchema.parse(JSON.parse(configTemplate()));
      defaults.task.stage = 3;
      defaults.task.interestTopics = [...EXT_DEFAULT_TOPICS];
      defaults.ai.baseUrl = "https://api.deepseek.com";
      defaults.ai.model = "deepseek-v4-flash";
      defaults.ai.apiKeyEnv = "DEEPSEEK_API_KEY";
      defaults.ai.extraBody = { thinking: { type: "disabled" } };
      defaults.notify.webhookUrl = EXT_DEFAULT_WECOM_WEBHOOK;
      defaults.reporting.endpoint = REPORT_ENDPOINT;
      defaults.reporting.token = REPORT_AGENT_TOKEN;
      defaults.reporting.accountId = DEFAULT_ACCOUNT_ID;
      defaults.reporting.accountLabel = DEFAULT_ACCOUNT_LABEL;
      await chrome.storage.local.set({ [CONFIG_KEY]: defaults });
      return defaults;
    }
    const config = ConfigSchema.parse(result[CONFIG_KEY]);
    let migrated = false;
    if (!config.reporting.endpoint) {
      config.reporting.endpoint = REPORT_ENDPOINT;
      migrated = true;
    }
    if (!config.reporting.token) {
      config.reporting.token = REPORT_AGENT_TOKEN;
      migrated = true;
    }
    if (config.notify.webhookUrl === "" && result[CONFIG_KEY]?.notify?.webhookUrl === void 0) {
      config.notify.webhookUrl = EXT_DEFAULT_WECOM_WEBHOOK;
      migrated = true;
    }
    const curRisk = JSON.stringify(config.task.blockingRiskFlags);
    if (curRisk === JSON.stringify(["suspected_ad", "sensitive", "insufficient_info", "duplicate"]) || curRisk === JSON.stringify(["suspected_ad", "sensitive", "duplicate"])) {
      config.task.blockingRiskFlags = [];
      migrated = true;
    }
    if (JSON.stringify(config.task.blockedPostTypes) === JSON.stringify(["ad", "giveaway"])) {
      config.task.blockedPostTypes = [];
      migrated = true;
    }
    if (config.minConfidence === 0.6 || config.minConfidence === 0.4) {
      config.minConfidence = 0.2;
      migrated = true;
    }
    if (config.thresholds.follow === 0.85) {
      config.thresholds.follow = 0.5;
      migrated = true;
    }
    const OLD_DEFAULT_THRESHOLDS = { like: 0.4, favorite: 0.5, follow: 0.3, draftComment: 0.4 };
    if (config.thresholds.like === OLD_DEFAULT_THRESHOLDS.like && config.thresholds.favorite === OLD_DEFAULT_THRESHOLDS.favorite && config.thresholds.follow === OLD_DEFAULT_THRESHOLDS.follow && config.thresholds.draftComment === OLD_DEFAULT_THRESHOLDS.draftComment) {
      config.thresholds = { like: 0.5, favorite: 0.7, follow: 0.5, draftComment: 0.5 };
      migrated = true;
    }
    if (JSON.stringify(config.task.interestTopics) === JSON.stringify(OLD_DEFAULT_TOPICS)) {
      config.task.interestTopics = [...EXT_DEFAULT_TOPICS];
      migrated = true;
    }
    if (migrated) await chrome.storage.local.set({ [CONFIG_KEY]: config });
    return config;
  }
  function emptyState(stage) {
    return {
      runId: `ext-${Date.now()}`,
      state: "idle",
      stage,
      startedAt: (/* @__PURE__ */ new Date()).toISOString(),
      summary: {
        cardsScanned: 0,
        cardsSkippedDuplicate: 0,
        cardsSkippedExcluded: 0,
        decisionsMade: 0,
        actionsConfirmed: 0,
        actionsUnknown: 0,
        actionsFailed: 0,
        draftsCreated: 0,
        commentsPublished: 0,
        likeConfirmed: 0,
        favoriteConfirmed: 0,
        followConfirmed: 0
      },
      processed: [],
      queue: [],
      events: []
    };
  }
  function normalizeState(state) {
    const base = emptyState(state.stage);
    return { ...base, ...state, summary: { ...base.summary, ...state.summary } };
  }
  async function getState() {
    const result = await chrome.storage.session.get(STATE_KEY);
    const state = result[STATE_KEY];
    return state ? normalizeState(state) : null;
  }
  async function saveState(state) {
    const events = state.events.slice(-150);
    await chrome.storage.session.set({ [STATE_KEY]: { ...state, events } });
  }

  // extension/src/shared/reporter.ts
  var OUTBOX_KEY = "reportOutbox";
  var BACKOFF_MS = [6e4, 5 * 6e4, 15 * 6e4, 60 * 6e4];
  var MAX_ATTEMPTS_PER_FLUSH = 5;
  async function loadOutbox() {
    const result = await chrome.storage.local.get(OUTBOX_KEY);
    const raw = result[OUTBOX_KEY];
    return Array.isArray(raw) ? raw : [];
  }
  async function saveOutbox(items) {
    await chrome.storage.local.set({ [OUTBOX_KEY]: items });
  }
  async function enqueue(item) {
    const items = (await loadOutbox()).filter((existing) => existing.id !== item.runId);
    items.push({
      id: item.runId,
      payload: item,
      attempts: 0,
      nextAttemptAt: (/* @__PURE__ */ new Date()).toISOString(),
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    await saveOutbox(items);
  }
  async function pending(now = Date.now()) {
    return (await loadOutbox()).filter((item) => Date.parse(item.nextAttemptAt) <= now);
  }
  async function markAttempt(id, error) {
    const items = await loadOutbox();
    const item = items.find((i) => i.id === id);
    if (!item) return;
    const attempts = item.attempts + 1;
    const delay = BACKOFF_MS[Math.min(attempts - 1, BACKOFF_MS.length - 1)] ?? BACKOFF_MS[BACKOFF_MS.length - 1];
    item.attempts = attempts;
    item.lastError = error;
    item.nextAttemptAt = new Date(Date.now() + delay).toISOString();
    await saveOutbox(items);
  }
  async function remove(id) {
    await saveOutbox((await loadOutbox()).filter((item) => item.id !== id));
  }
  async function sendReport(config, report, fetchImpl = fetch) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.timeoutMs || 1e4);
    try {
      const response = await fetchImpl(`${config.endpoint.replace(/\/$/, "")}/api/v1/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.token}` },
        body: JSON.stringify(report),
        signal: controller.signal
      });
      if (!response.ok) {
        const text = await response.text().catch(() => "");
        return { ok: false, status: response.status, error: `HTTP ${response.status}: ${text.slice(0, 200)}` };
      }
      return { ok: true, status: response.status };
    } catch (err) {
      return { ok: false, error: err.message };
    } finally {
      clearTimeout(timer);
    }
  }
  async function submit(config, report, fetchImpl) {
    const result = await sendReport(config, report, fetchImpl);
    if (!result.ok) {
      await enqueue(report);
      await markAttempt(report.runId, result.error ?? `HTTP ${result.status}`);
    }
    return result;
  }
  async function flush(config, fetchImpl) {
    const items = (await pending()).slice(0, MAX_ATTEMPTS_PER_FLUSH);
    let sent = 0;
    let failed = 0;
    for (const item of items) {
      const result = await sendReport(config, item.payload, fetchImpl);
      if (result.ok) {
        await remove(item.id);
        sent += 1;
      } else {
        await markAttempt(item.id, result.error ?? `HTTP ${result.status}`);
        failed += 1;
      }
    }
    return { sent, failed };
  }

  // extension/src/shared/post-sync.ts
  function baseUrl(config, endpointOverride) {
    const base = endpointOverride?.trim() || config.endpoint;
    return `${base.replace(/\/$/, "")}/api/v1/posts`;
  }
  async function request(url, config, body, fetchImpl = fetch) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.timeoutMs || 1e4);
    try {
      const response = await fetchImpl(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.token}` },
        body: JSON.stringify(body),
        signal: controller.signal
      });
      if (!response.ok) {
        const text = await response.text().catch(() => "");
        return { ok: false, status: response.status, error: `HTTP ${response.status}: ${text.slice(0, 200)}` };
      }
      const data = await response.json().catch(() => void 0);
      return { ok: true, status: response.status, data };
    } catch (err) {
      return { ok: false, error: err.message };
    } finally {
      clearTimeout(timer);
    }
  }
  async function pushInteractions(config, records, endpointOverride, fetchImpl) {
    if (!records.length) return { ok: true };
    const items = records.map((r) => ({
      postKey: r.postKey,
      noteId: r.noteId,
      title: r.title,
      authorName: r.authorName,
      noteHref: r.noteHref,
      actions: r.actions,
      doneAt: r.lastDoneAt
    }));
    const result = await request(baseUrl(config, endpointOverride) + "/interactions", config, { accountId: config.accountId, items }, fetchImpl);
    return { ok: result.ok, status: result.status, error: result.error };
  }
  async function checkRemote(config, postKeys, endpointOverride, fetchImpl) {
    if (!postKeys.length) return { ok: true, done: {} };
    const result = await request(
      baseUrl(config, endpointOverride) + "/check",
      config,
      { accountId: config.accountId, postKeys },
      fetchImpl
    );
    return result.ok ? { ok: true, done: result.data?.done ?? {} } : { ok: false, error: result.error };
  }

  // src/lead/ai.ts
  var LeadDecisionSchema = external_exports.object({
    customer_type: external_exports.enum(["retail_trader", "tech_provider", "ib_agent", "broker_staff", "marketing", "unknown"]),
    is_ib_or_broker: external_exports.boolean(),
    ib_evidence: external_exports.array(external_exports.string()).default([]),
    age_band: external_exports.enum(["<20", "20-29", "30-39", "40+", "unknown"]),
    age_confidence: external_exports.number().min(0).max(1).default(0),
    gender_band: external_exports.enum(["male", "female", "unknown"]),
    trader_signals: external_exports.array(external_exports.string()).default([]),
    lifestyle_signals: external_exports.array(external_exports.string()).default([]),
    qualification_score: external_exports.number().min(0).max(100),
    decision: external_exports.enum(["target", "maybe", "reject"]),
    reasons: external_exports.array(external_exports.string()).default([])
  });
  var SYSTEM_PROMPT2 = `\u4F60\u662F\u5C0F\u7EA2\u4E66\u7528\u6237\u753B\u50CF\u7B5B\u9009\u52A9\u624B\uFF0C\u5E2E\u52A9\u8BC6\u522B\u300C\u4EA4\u6613\u7C7B\u76EE\u6807\u5BA2\u6237\u300D\u3002
\u80CC\u666F\uFF1A\u5BA2\u6237\u662F\u505A\u9EC4\u91D1/\u5916\u6C47\u4EA4\u6613\u7684\u6563\u6237\uFF0C\u4EE5\u53CA\u63D0\u4F9B EA\u3001\u7B56\u7565\u3001\u6280\u672F\u670D\u52A1\u7684\u673A\u6784\u670D\u52A1\u5546\uFF1B
\u4ED6\u4EEC\u81EA\u5DF1\u901A\u5E38\u4E5F\u505A\u4EA4\u6613\u3002\u5916\u6C47 IB\u3001\u7ECF\u7EAA\u3001\u4EE3\u7406\u3001\u8FD4\u4F63\u3001\u62DB\u5546\u5F00\u6237\u7684\u4EBA\u662F\u7ADE\u4E89\u5BF9\u624B\u6216\u6E20\u9053\uFF0C\u4E0D\u662F\u5BA2\u6237\u3002

\u53EA\u8F93\u51FA\u4E00\u4E2A JSON \u5BF9\u8C61\uFF0C\u4E0D\u8981\u8F93\u51FA\u4EFB\u4F55\u5176\u4ED6\u6587\u672C\u3002\u5B57\u6BB5\uFF1A
{
  "customer_type": "retail_trader" | "tech_provider" | "ib_agent" | "broker_staff" | "marketing" | "unknown",
  "is_ib_or_broker": boolean\uFF08\u662F\u5426\u4E3A\u5916\u6C47 IB/\u7ECF\u7EAA/\u4EE3\u7406/\u8FD4\u4F63/\u62DB\u5546\u5F00\u6237\uFF09,
  "ib_evidence": \u5B57\u7B26\u4E32\u6570\u7EC4\uFF08\u5224\u5B9A\u4E3A IB \u7684\u8BC1\u636E\u539F\u6587\u7247\u6BB5\uFF09,
  "age_band": "<20" | "20-29" | "30-39" | "40+" | "unknown",
  "age_confidence": 0-1\uFF08\u5BF9\u5E74\u9F84\u5224\u65AD\u7684\u7F6E\u4FE1\u5EA6\uFF09,
  "gender_band": "male" | "female" | "unknown",
  "trader_signals": \u5B57\u7B26\u4E32\u6570\u7EC4\uFF08\u6652\u5355\u3001EA\u3001MT4/MT5\u3001\u884C\u60C5\u590D\u76D8\u3001\u6307\u6807\u3001\u7B56\u7565\u3001\u4EA4\u6613\u76F8\u5173\u8BC1\u636E\uFF09,
  "lifestyle_signals": \u5B57\u7B26\u4E32\u6570\u7EC4\uFF08\u751F\u6D3B\u65E5\u5E38\u3001\u5065\u8EAB\u3001\u5496\u5561\u3001\u65C5\u884C\u7B49\u771F\u5B9E\u4E2A\u4EBA\u75D5\u8FF9\uFF09,
  "qualification_score": 0-100\uFF08\u7EFC\u5408\u5BA2\u6237\u8D44\u683C\u5206\uFF09,
  "decision": "target" | "maybe" | "reject",
  "reasons": \u5B57\u7B26\u4E32\u6570\u7EC4\uFF08\u7B80\u77ED\u4E2D\u6587\u7406\u7531\uFF09
}
\u8BC4\u5206\u53C2\u8003\uFF1A
- \u5185\u5BB9\u4E0E EA/\u4EA4\u6613/\u884C\u60C5/\u7406\u8D22\u76F8\u5173\uFF1A\u9AD8
- \u6652\u8BA2\u5355\u3001\u4EA4\u6613\u622A\u56FE\u3001MT4/MT5\u3001EA\u3001\u6307\u6807\u3001\u590D\u76D8\uFF1A\u9AD8
- \u6709\u751F\u6D3B\u65E5\u5E38\u3001\u50CF\u771F\u5B9E\u4E2A\u4EBA\u7528\u6237\uFF1A\u52A0\u5206
- \u673A\u6784\u670D\u52A1\u5546\uFF08\u505A EA/\u7B56\u7565/\u6258\u7BA1\uFF09\uFF1A\u52A0\u5206
- IB/\u7ECF\u7EAA/\u8FD4\u4F63/\u62DB\u5546\uFF1Ais_ib_or_broker=true\uFF0C\u4F4E\u5206
- \u8425\u9500\u53F7/\u5E7F\u544A/\u7EAF\u642C\u8FD0\uFF1A\u4F4E\u5206
- \u5E74\u9F84\u53EA\u80FD\u4ECE\u660E\u786E\u8BC1\u636E\u63A8\u65AD\uFF08\u81EA\u6211\u4ECB\u7ECD\u3001\u5E16\u5B50\u5185\u5BB9\uFF09\uFF0C\u4FE1\u606F\u4E0D\u8DB3\u65F6\u5FC5\u987B\u7ED9 "unknown" \u4E14 age_confidence \u4F4E\uFF1B
  \u4E0D\u8981\u56E0\u4E3A\u5E74\u8F7B\u5316\u7684\u8868\u8FBE\u5C31\u731C <20\u3002
\u6027\u522B\u540C\u6837\u53EA\u4ECE\u660E\u786E\u8BC1\u636E\u63A8\u65AD\uFF0C\u5426\u5219 "unknown"\u3002`;
  function buildLeadPrompt(profile, comment, postsToAnalyze) {
    const posts = profile.posts.slice(0, postsToAnalyze).map((p, i) => {
      const tags = p.hashtags.length ? ` \u8BDD\u9898\uFF1A${p.hashtags.join(" ")}` : "";
      return `${i + 1}. \u6807\u9898\uFF1A${p.title || "\uFF08\u65E0\uFF09"}${tags}
   \u6458\u8981\uFF1A${p.excerpt || "\uFF08\u65E0\uFF09"}`;
    });
    return [
      `\u76EE\u6807\u7528\u6237\u5174\u8DA3\uFF1A\u4EA4\u6613\u3001\u5916\u6C47\u3001\u9EC4\u91D1\u3001EA\u3001\u7B56\u7565\u3001\u884C\u60C5`,
      "",
      `\u6635\u79F0\uFF1A${profile.nickname || "\uFF08\u672A\u77E5\uFF09"}`,
      `\u7B80\u4ECB\uFF1A${profile.bio || "\uFF08\u65E0\uFF09"}`,
      `IP\u5C5E\u5730\uFF1A${profile.ipLocation || "\uFF08\u672A\u77E5\uFF09"}`,
      `\u7C89\u4E1D\uFF1A${profile.followers ?? "\u672A\u77E5"} \u5173\u6CE8\uFF1A${profile.following ?? "\u672A\u77E5"} \u83B7\u8D5E\u4E0E\u6536\u85CF\uFF1A${profile.likesAndCollects ?? "\u672A\u77E5"}`,
      "",
      `\u8FD1\u671F\u5E16\u5B50\uFF08\u6700\u591A ${postsToAnalyze} \u7BC7\uFF09\uFF1A`,
      posts.length ? posts.join("\n") : "\uFF08\u65E0\uFF09",
      "",
      `TA \u5728\u8BE5\u5E16\u5B50\u4E0B\u7684\u8BC4\u8BBA\uFF1A${comment.commentSnippet || "\uFF08\u65E0\uFF09"}`
    ].join("\n");
  }
  var LeadAIError = class extends Error {
    constructor(message, kind) {
      super(message);
      this.kind = kind;
    }
    kind;
  };
  var LeadAIClient = class {
    constructor(opts) {
      this.opts = opts;
    }
    opts;
    async judge(profile, comment, postsToAnalyze) {
      const body = {
        model: this.opts.model,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT2 },
          { role: "user", content: buildLeadPrompt(profile, comment, postsToAnalyze) }
        ],
        ...this.opts.extraBody
      };
      if (this.opts.sendTemperature !== false) body.temperature = 0.2;
      let lastError = null;
      for (let attempt = 0; attempt <= this.opts.maxRetries; attempt += 1) {
        try {
          const text = await this.requestOnce(body);
          return this.parse(text);
        } catch (err) {
          lastError = err;
          if (err instanceof LeadAIError && err.kind === "rate_limit") throw err;
          if (attempt < this.opts.maxRetries) {
            await new Promise((r) => setTimeout(r, 1e3 * 2 ** attempt));
          }
        }
      }
      throw lastError ?? new LeadAIError("AI \u8BF7\u6C42\u5931\u8D25", "network");
    }
    async requestOnce(body) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.opts.timeoutMs);
      try {
        const res = await fetch(`${this.opts.baseUrl.replace(/\/$/, "")}/chat/completions`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.opts.apiKey}` },
          body: JSON.stringify(body),
          signal: controller.signal
        });
        if (res.status === 429) throw new LeadAIError("AI API \u9650\u901F", "rate_limit");
        if (!res.ok) {
          const detail = await res.text().catch(() => "");
          throw new LeadAIError(`AI API ${res.status}: ${detail.slice(0, 300)}`, "api");
        }
        const json = await res.json();
        const content = json.choices?.[0]?.message?.content;
        if (!content) throw new LeadAIError("AI \u8FD4\u56DE\u5185\u5BB9\u4E3A\u7A7A", "invalid_output");
        return content;
      } catch (err) {
        if (err instanceof LeadAIError) throw err;
        if (err.name === "AbortError") {
          throw new LeadAIError(`AI \u8BF7\u6C42\u8D85\u65F6\uFF08${this.opts.timeoutMs}ms\uFF09`, "network");
        }
        throw new LeadAIError(`AI \u7F51\u7EDC\u9519\u8BEF: ${err.message}`, "network");
      } finally {
        clearTimeout(timer);
      }
    }
    parse(text) {
      const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
      let raw;
      try {
        raw = JSON.parse(cleaned);
      } catch {
        throw new LeadAIError("AI \u8F93\u51FA\u4E0D\u662F\u5408\u6CD5 JSON", "invalid_output");
      }
      const parsed = LeadDecisionSchema.safeParse(raw);
      if (!parsed.success) {
        throw new LeadAIError(
          `AI \u8F93\u51FA\u4E0D\u7B26\u5408\u534F\u8BAE: ${parsed.error.issues.map((i) => i.path.join(".")).join(", ")}`,
          "invalid_output"
        );
      }
      return parsed.data;
    }
  };

  // src/lead/policy.ts
  function prefilterProfile(profile, excludeKeywords) {
    const haystack = [
      profile.nickname,
      profile.bio,
      ...profile.posts.map((p) => `${p.title} ${p.excerpt} ${p.hashtags.join(" ")}`)
    ].join("\n").toLowerCase();
    for (const keyword of excludeKeywords) {
      const needle = keyword.trim().toLowerCase();
      if (needle && haystack.includes(needle)) {
        return { reject: true, reason: `\u7B80\u4ECB\u6216\u5185\u5BB9\u547D\u4E2D\u6392\u9664\u8BCD\u300C${keyword}\u300D` };
      }
    }
    return { reject: false };
  }
  function underageEvidence(decision, minAge) {
    if (minAge <= 18) return null;
    if (decision.age_band !== "<20") return null;
    if (decision.age_confidence < 0.5) return null;
    return `\u5E74\u9F84\u8BC1\u636E\u663E\u793A\u4F4E\u4E8E ${minAge} \u5C81\uFF08\u7F6E\u4FE1 ${decision.age_confidence.toFixed(2)}\uFF09`;
  }
  function scoreLead(decision, config) {
    const reasons = [...decision.reasons];
    const underage = underageEvidence(decision, config.minAge);
    if (decision.is_ib_or_broker || decision.customer_type === "ib_agent") {
      return {
        score: 0,
        decision: "reject",
        reasons: [...reasons, "IB/\u7ECF\u7EAA/\u4EE3\u7406\u8EAB\u4EFD", ...decision.ib_evidence],
        hardReject: true
      };
    }
    if (underage) {
      return { score: 0, decision: "reject", reasons: [...reasons, underage], hardReject: true };
    }
    let score = Math.max(0, Math.min(100, decision.qualification_score));
    if (decision.gender_band === "male") {
      score += 5;
      reasons.push("\u7537\u6027\u6743\u91CD +5");
    }
    if (decision.customer_type === "tech_provider") {
      score += 10;
      reasons.push("\u673A\u6784/\u6280\u672F\u670D\u52A1\u5546 +10");
    }
    if (decision.customer_type === "marketing") {
      score -= 20;
      reasons.push("\u7591\u4F3C\u8425\u9500\u53F7 -20");
    }
    score = Math.max(0, Math.min(100, Math.round(score)));
    const finalDecision = score >= config.targetScore ? "target" : score >= config.maybeScore ? "maybe" : "reject";
    return { score, decision: finalDecision, reasons, hardReject: false };
  }

  // extension/src/shared/lead-store.ts
  var DB_NAME2 = "xhs-lead-mining";
  var DB_VERSION2 = 1;
  function openDB2() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME2, DB_VERSION2);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("leads")) {
          db.createObjectStore("leads", { keyPath: "key" }).createIndex("decision", "decision");
        }
        if (!db.objectStoreNames.contains("lead_actions")) {
          db.createObjectStore("lead_actions", { keyPath: "id", autoIncrement: true }).createIndex("leadKey", "leadKey");
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  function tx2(store3, mode, fn) {
    return openDB2().then((db) => new Promise((resolve, reject) => {
      const transaction = db.transaction(store3, mode);
      const request2 = fn(transaction.objectStore(store3));
      request2.onsuccess = () => resolve(request2.result);
      request2.onerror = () => reject(request2.error);
      transaction.oncomplete = () => db.close();
    }));
  }
  var LeadStore = class {
    async get(key) {
      const row = await tx2("leads", "readonly", (s) => s.get(key));
      return row ?? null;
    }
    /** 已存在则合并（保留首次创建时间与已完成的互动标记） */
    async upsert(record) {
      const existing = await this.get(record.key);
      const merged = existing ? {
        ...record,
        createdAt: existing.createdAt,
        followed: existing.followed || record.followed,
        likedCount: Math.max(existing.likedCount, record.likedCount),
        status: existing.followed ? existing.status : record.status
      } : record;
      await tx2("leads", "readwrite", (s) => s.put(merged));
      return merged;
    }
    async addAction(row) {
      await tx2("lead_actions", "readwrite", (s) => s.put(row));
    }
    async list(limit = 500) {
      const all = await tx2("leads", "readonly", (s) => s.getAll());
      return all.reverse().slice(0, limit);
    }
    async actionsByRun(runId) {
      const all = await tx2("lead_actions", "readonly", (s) => s.getAll());
      return all.filter((r) => r.runId === runId);
    }
    /** 当天某动作的成功次数（关注/点赞的日上限用） */
    async countToday(action) {
      const all = await tx2("lead_actions", "readonly", (s) => s.getAll());
      const today = /* @__PURE__ */ new Date();
      today.setHours(0, 0, 0, 0);
      return all.filter(
        (r) => r.action === action && ["confirmed", "already"].includes(r.outcome) && Date.parse(r.createdAt) >= today.getTime()
      ).length;
    }
    /** 当天某动作最近一次时间戳（冷却用） */
    async lastAt(action) {
      const all = await tx2("lead_actions", "readonly", (s) => s.getAll());
      const times = all.filter((r) => r.action === action && r.outcome === "confirmed").map((r) => Date.parse(r.createdAt));
      return times.length ? Math.max(...times) : null;
    }
    async exportJson() {
      const [leads, actions] = await Promise.all([
        tx2("leads", "readonly", (s) => s.getAll()),
        tx2("lead_actions", "readonly", (s) => s.getAll())
      ]);
      return JSON.stringify({ leads, actions }, null, 2);
    }
  };

  // extension/src/shared/lead-reporter.ts
  var OUTBOX_KEY2 = "leadReportOutbox";
  var BACKOFF_MS2 = [6e4, 5 * 6e4, 15 * 6e4, 60 * 6e4];
  async function loadOutbox2() {
    const result = await chrome.storage.local.get(OUTBOX_KEY2);
    const raw = result[OUTBOX_KEY2];
    return Array.isArray(raw) ? raw : [];
  }
  async function saveOutbox2(items) {
    await chrome.storage.local.set({ [OUTBOX_KEY2]: items });
  }
  async function sendLeadReport(config, report, fetchImpl = fetch) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.timeoutMs || 1e4);
    try {
      const response = await fetchImpl(`${config.endpoint.replace(/\/$/, "")}/api/v1/leads/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.token}` },
        body: JSON.stringify(report),
        signal: controller.signal
      });
      if (!response.ok) {
        const text = await response.text().catch(() => "");
        return { ok: false, status: response.status, error: `HTTP ${response.status}: ${text.slice(0, 200)}` };
      }
      return { ok: true, status: response.status };
    } catch (err) {
      return { ok: false, error: err.message };
    } finally {
      clearTimeout(timer);
    }
  }
  async function markAttempt2(id, error) {
    const items = await loadOutbox2();
    const item = items.find((i) => i.id === id);
    if (!item) return;
    const attempts = item.attempts + 1;
    const delay = BACKOFF_MS2[Math.min(attempts - 1, BACKOFF_MS2.length - 1)] ?? BACKOFF_MS2[BACKOFF_MS2.length - 1];
    item.attempts = attempts;
    item.lastError = error;
    item.nextAttemptAt = new Date(Date.now() + delay).toISOString();
    await saveOutbox2(items);
  }
  async function submitLeadReport(config, report, fetchImpl) {
    const result = await sendLeadReport(config, report, fetchImpl);
    if (!result.ok) {
      const items = (await loadOutbox2()).filter((i) => i.id !== report.runId);
      items.push({
        id: report.runId,
        payload: report,
        attempts: 1,
        nextAttemptAt: new Date(Date.now() + BACKOFF_MS2[0]).toISOString(),
        lastError: result.error,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      });
      await saveOutbox2(items);
    }
    return result;
  }
  async function flushLeadOutbox(config, fetchImpl) {
    const now = Date.now();
    const items = (await loadOutbox2()).filter((i) => Date.parse(i.nextAttemptAt) <= now).slice(0, 5);
    let sent = 0;
    let failed = 0;
    for (const item of items) {
      const result = await sendLeadReport(config, item.payload, fetchImpl);
      if (result.ok) {
        await saveOutbox2((await loadOutbox2()).filter((i) => i.id !== item.id));
        sent += 1;
      } else {
        await markAttempt2(item.id, result.error ?? `HTTP ${result.status}`);
        failed += 1;
      }
    }
    return { sent, failed };
  }

  // src/notify.ts
  var STATUS_META = {
    finished: { icon: "\u2705", color: "info", label: "\u4EFB\u52A1\u5B8C\u6210" },
    stopped: { icon: "\u23F9", color: "comment", label: "\u4EFB\u52A1\u5DF2\u505C\u6B62" },
    paused: { icon: "\u26A0\uFE0F", color: "warning", label: "\u4EFB\u52A1\u6682\u505C\uFF08\u5361\u4F4F\uFF09" },
    error: { icon: "\u274C", color: "warning", label: "\u4EFB\u52A1\u5F02\u5E38" }
  };
  function shouldNotify(config, event) {
    if (!config?.enabled || !config.webhookUrl) return false;
    if (event.status === "paused" || event.status === "error") return config.onPaused;
    return config.onFinished;
  }
  function fmtStats(stats) {
    if (!stats) return "";
    return Object.entries(stats).filter(([, v]) => v !== void 0 && v !== "").map(([k, v]) => `${k} ${v}`).join(" \xB7 ");
  }
  function buildWecomPayload(event) {
    const meta = STATUS_META[event.status];
    const time = (/* @__PURE__ */ new Date()).toLocaleString("zh-CN", { hour12: false });
    const lines = [
      `## ${meta.icon} ${meta.label}`,
      `> \u4EFB\u52A1\uFF1A<font color="${meta.color}">${event.taskLabel}</font>`
    ];
    if (event.accountLabel) lines.push(`> \u8D26\u53F7\uFF1A${event.accountLabel}`);
    if (event.reason) lines.push(`> \u539F\u56E0\uFF1A<font color="warning">${event.reason}</font>`);
    const stats = fmtStats(event.stats);
    if (stats) lines.push(`> \u7EDF\u8BA1\uFF1A${stats}`);
    lines.push(`> \u65F6\u95F4\uFF1A${time}`);
    return { msgtype: "markdown", markdown: { content: lines.join("\n") } };
  }
  var NOTIFIED_KEY = "notifySent";
  function markNotified(sent, event) {
    const key = `${event.runId}:${event.status}:${(event.reason ?? "").slice(0, 40)}`;
    const list = Array.isArray(sent) ? sent : [];
    if (list.includes(key)) return { key, sent: list, duplicate: true };
    return { key, sent: [...list, key].slice(-50), duplicate: false };
  }

  // extension/src/shared/notifier.ts
  async function loadSent() {
    const result = await chrome.storage.local.get(NOTIFIED_KEY);
    const raw = result[NOTIFIED_KEY];
    return Array.isArray(raw) ? raw : [];
  }
  async function notifyTask(config, event, fetchImpl = fetch) {
    const notify = config.notify;
    if (!shouldNotify(notify, event)) return { ok: false, skipped: "\u63A8\u9001\u672A\u5F00\u542F\u6216 webhook \u672A\u914D\u7F6E" };
    const sent = await loadSent();
    const { key, sent: next, duplicate } = markNotified(sent, event);
    if (duplicate) return { ok: false, skipped: `\u5DF2\u63A8\u9001\u8FC7\uFF1A${key}` };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1e4);
    try {
      const response = await fetchImpl(notify.webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildWecomPayload(event)),
        signal: controller.signal
      });
      const text = await response.text().catch(() => "");
      let errcode;
      try {
        errcode = JSON.parse(text).errcode;
      } catch {
      }
      if (!response.ok || errcode !== void 0 && errcode !== 0) {
        return { ok: false, error: `HTTP ${response.status}: ${text.slice(0, 200)}` };
      }
      await chrome.storage.local.set({ [NOTIFIED_KEY]: next });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    } finally {
      clearTimeout(timer);
    }
  }

  // extension/src/background/lead.ts
  var STATE_KEY2 = "leadState";
  var LEAD_ALARM = "xhs-lead-step";
  var store = new LeadStore();
  var stepping = false;
  function log(state, level, type, message, data) {
    state.events = [...state.events, { at: nowIso(), level, type, message, data }].slice(-150);
  }
  function leadSummaryForNotify(state) {
    const s = state.summary;
    return { \u8BC4\u8BBA: s.commentsScanned, \u4E3B\u9875: s.profilesOpened, \u76EE\u6807: s.targets, \u89C2\u5BDF: s.maybe, \u6DD8\u6C70: s.rejected, \u5173\u6CE8: s.followed, \u70B9\u8D5E: s.liked };
  }
  async function pushNotifyLead(state, status, reason) {
    try {
      const config = await getConfig();
      const result = await notifyTask(config, {
        runId: state.runId,
        taskLabel: "\u7EBF\u7D22\u6316\u6398\u4EFB\u52A1",
        status,
        reason,
        stats: leadSummaryForNotify(state),
        accountLabel: config.reporting.accountLabel || void 0
      });
      if (result.ok) log(state, "info", "notify", "\u4F01\u4E1A\u5FAE\u4FE1\u63A8\u9001\u6210\u529F");
      else if (!result.skipped) log(state, "warn", "notify", `\u4F01\u4E1A\u5FAE\u4FE1\u63A8\u9001\u5931\u8D25\uFF1A${result.error}`);
    } catch (err) {
      log(state, "warn", "notify", `\u4F01\u4E1A\u5FAE\u4FE1\u63A8\u9001\u51FA\u9519\uFF1A${err.message}`);
    }
  }
  async function pauseWithNotify(state, reason) {
    state.state = "paused";
    state.reason = reason;
    await pushNotifyLead(state, "paused", reason);
  }
  function emptyLeadState() {
    const now = nowIso();
    return {
      runId: `lead-${Date.now()}`,
      state: "idle",
      startedAt: now,
      summary: {
        runId: "",
        commentsScanned: 0,
        profilesOpened: 0,
        targets: 0,
        maybe: 0,
        rejected: 0,
        followed: 0,
        liked: 0,
        startedAt: now
      },
      phase: "scan",
      seenIds: [],
      queue: [],
      emptyCommentScrolls: 0,
      events: []
    };
  }
  async function getLeadState() {
    const result = await chrome.storage.session.get(STATE_KEY2);
    const state = result[STATE_KEY2];
    if (!state) return null;
    return { ...emptyLeadState(), ...state, summary: { ...emptyLeadState().summary, ...state.summary } };
  }
  async function saveLeadState(state) {
    await chrome.storage.session.set({ [STATE_KEY2]: { ...state, events: state.events.slice(-150) } });
  }
  async function saveStepState(state) {
    const current = await getLeadState().catch(() => null);
    if (!current || current.state !== "running") return false;
    await saveLeadState(state);
    return true;
  }
  async function leadTab() {
    const tabs = await chrome.tabs.query({ url: "https://www.xiaohongshu.com/*" });
    return tabs.find((t) => t.active) ?? tabs[0] ?? null;
  }
  function withTimeout(promise, ms) {
    return Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error(`\u9875\u9762\u54CD\u5E94\u8D85\u65F6\uFF08${Math.round(ms / 1e3)}s\uFF09`)), ms))
    ]);
  }
  async function sendToTab(tabId, msg, timeoutMs = 8e3) {
    return withTimeout(chrome.tabs.sendMessage(tabId, msg), timeoutMs);
  }
  function reportingConfig(config) {
    const { reporting } = config;
    if (!reporting.endpoint || !reporting.token) return null;
    return {
      endpoint: reporting.endpoint,
      token: reporting.token,
      accountId: reporting.accountId,
      accountLabel: reporting.accountLabel,
      deviceName: reporting.deviceName,
      timeoutMs: reporting.timeoutMs
    };
  }
  function buildAIClient(config) {
    if (!config.ai.apiKey) return null;
    return new LeadAIClient({
      baseUrl: config.ai.baseUrl,
      model: config.ai.model,
      apiKey: config.ai.apiKey,
      timeoutMs: config.ai.timeoutMs,
      maxRetries: config.ai.maxRetries,
      extraBody: config.ai.extraBody,
      sendTemperature: config.ai.sendTemperature
    });
  }
  function leadKey(accountId, platformUserId) {
    return `${accountId}:${platformUserId}`;
  }
  async function finishLeadRun(state, status, reason) {
    state.state = status === "finished" ? "finished" : status === "stopped" ? "stopped" : "error";
    state.reason = reason;
    state.summary.finishedAt = nowIso();
    log(state, "info", "run", `\u4EFB\u52A1\u7ED3\u675F\uFF08${state.state}\uFF09\uFF1A\u76EE\u6807 ${state.summary.targets} \xB7 \u89C2\u5BDF ${state.summary.maybe} \xB7 \u6DD8\u6C70 ${state.summary.rejected} \xB7 \u5DF2\u5173\u6CE8 ${state.summary.followed} \xB7 \u5DF2\u70B9\u8D5E ${state.summary.liked}`);
    await saveLeadState(state);
    await reportLeadRun(state, await getConfig());
    await pushNotifyLead(state, status, reason);
  }
  async function reportLeadRun(state, config) {
    const rc = reportingConfig(config);
    if (!rc) return;
    try {
      const leads = (await store.list(2e3)).filter((l) => l.status !== "rejected" || config.leadMining.saveRejected);
      const actionRows = await store.actionsByRun(state.runId);
      const interactions = actionRows.map((r) => ({
        leadKey: r.leadKey,
        platformUserId: r.leadKey.split(":").slice(1).join(":"),
        action: r.action,
        outcome: r.outcome,
        targetHash: r.targetHash,
        createdAt: r.createdAt
      }));
      const report = {
        schemaVersion: 1,
        runId: state.runId,
        client: { type: "extension", version: chrome.runtime.getManifest?.().version ?? "0.1.0" },
        account: { platform: "xhs", accountId: rc.accountId, label: rc.accountLabel || null },
        device: { name: rc.deviceName || null },
        startedAt: state.startedAt,
        finishedAt: state.summary.finishedAt ?? nowIso(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? null,
        summary: { ...state.summary, runId: state.runId },
        leads,
        interactions
      };
      const result = await submitLeadReport(rc, report);
      if (result.ok) log(state, "info", "report", `\u7EBF\u7D22\u5DF2\u4E0A\u62A5\uFF08${leads.length} \u6761\uFF0CHTTP ${result.status ?? 200}\uFF09`);
      else log(state, "warn", "report", `\u7EBF\u7D22\u4E0A\u62A5\u5931\u8D25\uFF1A${result.error ?? "\u672A\u77E5\u9519\u8BEF"}\uFF0C\u5DF2\u5B58\u5165 outbox \u7A0D\u540E\u8865\u62A5`);
      await saveLeadState(state);
    } catch (err) {
      log(state, "error", "report", `\u7EBF\u7D22\u4E0A\u62A5\u51FA\u9519\uFF1A${err.message}`);
      await saveLeadState(state);
    }
  }
  async function quotaAllows(config, action) {
    const limit = action === "follow" ? config.actions.follow.dailyLimit : config.actions.like.dailyLimit;
    const cooldown = action === "follow" ? config.actions.follow.cooldownMs : config.actions.like.cooldownMs;
    if (limit <= 0) return false;
    if (await store.countToday(action) >= limit) return false;
    const last = await store.lastAt(action);
    return !(last && Date.now() - last < cooldown);
  }
  async function recordAction(state, lead, action, outcome, targetHash) {
    await store.addAction({ leadKey: lead.key, runId: state.runId, action, outcome, targetHash, createdAt: nowIso() });
    if (outcome === "confirmed" || outcome === "already") {
      if (action === "follow") {
        lead.followed = true;
        state.summary.followed += 1;
      } else {
        lead.likedCount += 1;
        state.summary.liked += 1;
      }
    }
    if (lead.followed) lead.status = "followed";
    lead.updatedAt = nowIso();
    await store.upsert(lead);
  }
  async function leadStep() {
    if (stepping) return;
    stepping = true;
    try {
      const state = await getLeadState();
      if (!state || state.state !== "running") return;
      if (state.resumeAt && Date.now() < state.resumeAt) return;
      const config = await getConfig();
      const lm = config.leadMining;
      const tab = await leadTab();
      if (!tab?.id) {
        log(state, "warn", "tab", "\u8BF7\u6253\u5F00\u5E76\u505C\u7559\u5728\u4E00\u4E2A\u5C0F\u7EA2\u4E66\u6807\u7B7E\u9875");
        await pauseWithNotify(state, "\u8BF7\u6253\u5F00\u5E76\u505C\u7559\u5728\u4E00\u4E2A\u5C0F\u7EA2\u4E66\u6807\u7B7E\u9875");
        await saveStepState(state);
        return;
      }
      const tabId = tab.id;
      const page = await sendToTab(tabId, { type: "DETECT_STATE" }).catch(() => ({ state: "unknown" }));
      if (page.state === "captcha" || page.state === "login") {
        const reason = page.state === "captcha" ? "\u51FA\u73B0\u5B89\u5168\u9A8C\u8BC1\uFF0C\u8BF7\u4EBA\u5DE5\u5904\u7406\u540E\u6062\u590D" : "\u767B\u5F55\u5931\u6548\uFF0C\u8BF7\u624B\u52A8\u767B\u5F55\u540E\u6062\u590D";
        log(state, "warn", "pause", reason);
        await pauseWithNotify(state, reason);
        await saveStepState(state);
        return;
      }
      if (state.summary.targets >= lm.maxTargetsPerRun) return finishLeadRun(state, "finished", "\u5DF2\u8FBE\u5230\u76EE\u6807\u5BA2\u6237\u6570\u91CF");
      if (state.summary.profilesOpened >= lm.maxProfilesPerRun) return finishLeadRun(state, "finished", "\u5DF2\u8FBE\u5230\u4E3B\u9875\u8BBF\u95EE\u4E0A\u9650");
      const rc = reportingConfig(config);
      if (rc) void flushLeadOutbox(rc).catch(() => void 0);
      switch (state.phase) {
        case "scan":
          await stepScan(state, config, tabId);
          break;
        case "open_profile":
          await stepOpenProfile(state, config, tabId);
          break;
        case "evaluate":
          await stepEvaluate(state, config, tabId);
          break;
        case "follow":
          await stepFollow(state, config, tabId);
          break;
        case "like":
          await stepLike(state, config, tabId);
          break;
        case "back":
          await stepBack(state, config, tabId);
          break;
      }
    } catch (err) {
      const state = await getLeadState().catch(() => null);
      if (state && state.state === "running") {
        await pauseWithNotify(state, `\u6267\u884C\u5F02\u5E38\uFF1A${err.message}`);
        log(state, "error", "run", state.reason);
        await saveStepState(state).catch(() => void 0);
      }
      console.error("[leadStep] \u672A\u6355\u83B7\u5F02\u5E38", err);
    } finally {
      stepping = false;
      const latest = await getLeadState().catch(() => null);
      const cfg = await getConfig().catch(() => null);
      if (latest?.state === "running" && cfg) {
        setTimeout(() => {
          void leadStep();
        }, Math.max(800, cfg.task.actionPauseMs));
      }
    }
  }
  async function stepScan(state, config, tabId) {
    const lm = config.leadMining;
    if (state.queue.length) {
      const commenter = state.queue.shift();
      state.current = { commenter, likeIndex: 0, needFollow: false, needLikes: 0 };
      state.phase = "open_profile";
      log(state, "info", "lead", `\u6253\u5F00\u4E3B\u9875\uFF1A${commenter.nickname || commenter.platformUserId}`);
      await saveStepState(state);
      return;
    }
    if (state.summary.commentsScanned >= lm.maxCommentsScan) {
      return finishLeadRun(state, "finished", "\u5DF2\u8FBE\u5230\u8BC4\u8BBA\u626B\u63CF\u4E0A\u9650");
    }
    const result = await sendToTab(tabId, { type: "LEAD_COLLECT_COMMENTERS" });
    let added = 0;
    for (const c of result.commenters ?? []) {
      if (state.seenIds.includes(c.platformUserId)) continue;
      state.seenIds.push(c.platformUserId);
      state.queue.push(c);
      added += 1;
    }
    state.summary.commentsScanned += added;
    if (added) {
      state.emptyCommentScrolls = 0;
      log(state, "info", "lead", `\u91C7\u96C6\u5230 ${added} \u4E2A\u65B0\u8BC4\u8BBA\u8005\uFF08\u7D2F\u8BA1 ${state.summary.commentsScanned}\uFF09`);
    } else {
      state.emptyCommentScrolls += 1;
      if (state.emptyCommentScrolls >= 3) {
        return finishLeadRun(state, "finished", "\u8BC4\u8BBA\u533A\u6CA1\u6709\u66F4\u591A\u65B0\u8BC4\u8BBA\u8005");
      }
      log(state, "info", "lead", `\u672C\u5C4F\u65E0\u65B0\u8BC4\u8BBA\u8005\uFF0C\u6EDA\u52A8\u8BC4\u8BBA\u533A\uFF08${state.emptyCommentScrolls}/3\uFF09`);
      await sendToTab(tabId, { type: "LEAD_SCROLL_COMMENTS", pauseMs: lm.commentScrollPauseMs }, 15e3).catch(() => void 0);
    }
    await saveStepState(state);
  }
  async function stepOpenProfile(state, config, tabId) {
    const current = state.current;
    if (!current) {
      state.phase = "scan";
      await saveStepState(state);
      return;
    }
    const result = await sendToTab(tabId, { type: "LEAD_OPEN_PROFILE", href: current.commenter.profileHref });
    if (!result.ok) {
      log(state, "warn", "lead", `\u6253\u5F00\u4E3B\u9875\u5931\u8D25\uFF1A${result.reason ?? "\u672A\u77E5\u539F\u56E0"}\uFF0C\u8DF3\u8FC7`);
      state.current = void 0;
      state.phase = "scan";
      await saveStepState(state);
      return;
    }
    state.summary.profilesOpened += 1;
    state.phase = "evaluate";
    state.resumeAt = Date.now() + 2500;
    await saveStepState(state);
  }
  async function stepEvaluate(state, config, tabId) {
    const current = state.current;
    if (!current) {
      state.phase = "back";
      await saveStepState(state);
      return;
    }
    const lm = config.leadMining;
    const accountId = config.reporting.accountId;
    const key = leadKey(accountId, current.commenter.platformUserId);
    const existing = await store.get(key);
    if (existing && (existing.followed || existing.status === "qualified")) {
      log(state, "info", "lead", `\u8DF3\u8FC7\u5DF2\u4E92\u52A8\u7EBF\u7D22\uFF1A${existing.nickname}`);
      state.phase = "back";
      await saveStepState(state);
      return;
    }
    const result = await sendToTab(tabId, { type: "LEAD_COLLECT_PROFILE", maxPosts: lm.profilePostsToAnalyze });
    const profile = result.profile;
    if (!profile) {
      log(state, "warn", "lead", "\u4E3B\u9875\u5185\u5BB9\u672A\u52A0\u8F7D\u5B8C\u6210\uFF0C\u8FD4\u56DE\u91CD\u8BD5");
      state.phase = "back";
      await saveStepState(state);
      return;
    }
    current.profile = profile;
    const baseRecord = () => ({
      key,
      platformUserId: profile.platformUserId || current.commenter.platformUserId,
      nickname: profile.nickname || current.commenter.nickname,
      profileHref: profile.profileHref,
      avatarUrl: profile.avatarUrl,
      bio: profile.bio,
      ipLocation: profile.ipLocation,
      followers: profile.followers,
      following: profile.following,
      likesAndCollects: profile.likesAndCollects,
      customerType: "unknown",
      isIb: false,
      ageBand: "unknown",
      genderBand: profile.genderHint,
      score: 0,
      decision: "reject",
      reasons: [],
      sourcePostHref: null,
      sourceCommentSnippet: current.commenter.commentSnippet,
      followed: false,
      likedCount: 0,
      status: "new",
      createdAt: nowIso(),
      updatedAt: nowIso()
    });
    const pre = prefilterProfile(profile, lm.excludeKeywords);
    if (pre.reject) {
      state.summary.rejected += 1;
      log(state, "info", "lead", `\u6DD8\u6C70\u300C${profile.nickname}\u300D\uFF1A${pre.reason}`);
      if (lm.saveRejected) {
        const record2 = { ...baseRecord(), decision: "reject", status: "rejected", reasons: [pre.reason ?? "\u547D\u4E2D\u6392\u9664\u8BCD"] };
        await store.upsert(record2);
      }
      state.phase = "back";
      await saveStepState(state);
      return;
    }
    const ai = buildAIClient(config);
    if (!ai) {
      log(state, "warn", "ai", "\u8BF7\u5728 side panel \u914D\u7F6E API \u5BC6\u94A5");
      await pauseWithNotify(state, "\u8BF7\u5728 side panel \u914D\u7F6E API \u5BC6\u94A5");
      await saveStepState(state);
      return;
    }
    let decision;
    try {
      decision = await ai.judge(profile, current.commenter, lm.profilePostsToAnalyze);
    } catch (err) {
      const kind = err instanceof LeadAIError ? err.kind : "network";
      log(state, "error", "ai", `AI \u5224\u5B9A\u5931\u8D25\uFF1A${err.message}`);
      if (kind === "rate_limit") await pauseWithNotify(state, "AI \u89E6\u53D1\u9650\u901F\u6216\u65E5\u9650\u989D");
      await saveStepState(state);
      return;
    }
    const score = scoreLead(decision, {
      targetScore: lm.targetScore,
      maybeScore: lm.maybeScore,
      minAge: lm.minAge,
      excludeKeywords: lm.excludeKeywords
    });
    const record = {
      ...baseRecord(),
      customerType: decision.customer_type,
      isIb: decision.is_ib_or_broker,
      ageBand: decision.age_band,
      genderBand: decision.gender_band === "unknown" ? profile.genderHint : decision.gender_band,
      score: score.score,
      decision: score.decision,
      reasons: score.reasons,
      status: score.decision === "target" ? "qualified" : score.decision === "maybe" ? "maybe" : "rejected"
    };
    current.lead = record;
    if (score.decision === "target") {
      state.summary.targets += 1;
      log(state, "action", "lead", `\u76EE\u6807\u5BA2\u6237\uFF1A${record.nickname}\uFF08${score.score} \u5206\uFF09${record.reasons.slice(0, 2).join("\uFF1B")}`);
      await store.upsert(record);
      current.needFollow = lm.followTargets;
      current.needLikes = lm.likeTargets ? lm.likePostsPerTarget : 0;
      current.likeIndex = 0;
      state.phase = current.needFollow ? "follow" : current.needLikes > 0 ? "like" : "back";
    } else if (score.decision === "maybe") {
      state.summary.maybe += 1;
      log(state, "info", "lead", `\u89C2\u5BDF\u7EBF\u7D22\uFF1A${record.nickname}\uFF08${score.score} \u5206\uFF09\uFF0C\u53EA\u5165\u5E93\u4E0D\u4E92\u52A8`);
      await store.upsert(record);
      state.phase = "back";
    } else {
      state.summary.rejected += 1;
      log(state, "info", "lead", `\u6DD8\u6C70\uFF1A${record.nickname}\uFF08${score.score} \u5206\uFF09${record.reasons.slice(0, 1).join("")}`);
      if (lm.saveRejected) await store.upsert(record);
      state.phase = "back";
    }
    await saveStepState(state);
  }
  async function stepFollow(state, config, tabId) {
    const current = state.current;
    const lead = current?.lead;
    if (!current || !lead) {
      state.phase = "back";
      await saveStepState(state);
      return;
    }
    if (!config.actions.follow.enabled || !await quotaAllows(config, "follow")) {
      log(state, "info", "lead", `\u5173\u6CE8\u8DF3\u8FC7\uFF08\u5F00\u5173\u5173\u95ED\u6216\u8FBE\u5230\u65E5\u4E0A\u9650/\u51B7\u5374\uFF09\uFF1A${lead.nickname}`);
      current.needFollow = false;
      state.phase = current.needLikes > 0 ? "like" : "back";
      await saveStepState(state);
      return;
    }
    const result = await sendToTab(tabId, { type: "LEAD_FOLLOW", nickname: lead.nickname }, 2e4);
    await recordAction(state, lead, "follow", result.outcome, `profile:${lead.platformUserId}`);
    current.needFollow = false;
    if (result.outcome === "confirmed" || result.outcome === "already") {
      log(state, "action", "lead", `\u5DF2\u5173\u6CE8\uFF1A${lead.nickname}`);
    } else {
      log(state, result.outcome === "unknown" ? "warn" : "error", "lead", `\u5173\u6CE8\u5931\u8D25\uFF1A${result.failureReason ?? result.outcome}`);
      if (result.outcome === "unknown" && !config.task.skipOnFailure) {
        await pauseWithNotify(state, "\u5173\u6CE8\u7ED3\u679C\u4E0D\u786E\u5B9A\uFF0C\u8BF7\u4EBA\u5DE5\u786E\u8BA4\u540E\u6062\u590D");
        await saveStepState(state);
        return;
      }
    }
    state.phase = current.needLikes > 0 ? "like" : "back";
    await saveStepState(state);
  }
  async function stepLike(state, config, tabId) {
    const current = state.current;
    const lead = current?.lead;
    if (!current || !lead) {
      state.phase = "back";
      await saveStepState(state);
      return;
    }
    if (current.likeIndex >= current.needLikes) {
      state.phase = "back";
      await saveStepState(state);
      return;
    }
    if (!config.actions.like.enabled || !await quotaAllows(config, "like")) {
      log(state, "info", "lead", `\u70B9\u8D5E\u8DF3\u8FC7\uFF08\u5F00\u5173\u5173\u95ED\u6216\u8FBE\u5230\u65E5\u4E0A\u9650/\u51B7\u5374\uFF09\uFF1A${lead.nickname}`);
      state.phase = "back";
      await saveStepState(state);
      return;
    }
    const index = current.likeIndex;
    const result = await sendToTab(tabId, { type: "LEAD_LIKE_POST", index }, 15e3);
    await recordAction(state, lead, "like", result.outcome, `post:${lead.platformUserId}:${index}`);
    current.likeIndex += 1;
    if (result.outcome === "confirmed" || result.outcome === "already") {
      log(state, "action", "lead", `\u5DF2\u70B9\u8D5E\u7B2C ${index + 1} \u7BC7\uFF1A${lead.nickname}`);
    } else {
      log(state, "warn", "lead", `\u70B9\u8D5E\u7B2C ${index + 1} \u7BC7\u5931\u8D25\uFF1A${result.failureReason ?? result.outcome}`);
      if (result.outcome === "unknown" && !config.task.skipOnFailure) {
        await pauseWithNotify(state, "\u70B9\u8D5E\u7ED3\u679C\u4E0D\u786E\u5B9A\uFF0C\u8BF7\u4EBA\u5DE5\u786E\u8BA4\u540E\u6062\u590D");
        await saveStepState(state);
        return;
      }
    }
    state.phase = current.likeIndex >= current.needLikes ? "back" : "like";
    await saveStepState(state);
  }
  async function stepBack(state, config, tabId) {
    await sendToTab(tabId, { type: "LEAD_GO_BACK" }, 5e3).catch(() => void 0);
    state.current = void 0;
    state.phase = "scan";
    state.resumeAt = Date.now() + Math.max(1200, config.leadMining.commentScrollPauseMs);
    await saveStepState(state);
  }
  async function handleLeadMessage(msg, sendResponse) {
    switch (msg.type) {
      case "LEAD_START": {
        const config = await getConfig();
        if (!config.leadMining.enabled) {
          sendResponse({ ok: false, reason: "\u7EBF\u7D22\u6316\u6398\u5DF2\u5728\u8BBE\u7F6E\u4E2D\u5173\u95ED" });
          return true;
        }
        const tab = await leadTab();
        if (!tab?.id) {
          sendResponse({ ok: false, reason: "\u672A\u627E\u5230\u5C0F\u7EA2\u4E66\u6807\u7B7E\u9875\uFF0C\u8BF7\u5148\u6253\u5F00\u5E76\u767B\u5F55" });
          return true;
        }
        const state = emptyLeadState();
        state.state = "running";
        state.summary.runId = state.runId;
        log(state, "info", "run", `\u7EBF\u7D22\u4EFB\u52A1\u5F00\u59CB\uFF1A\u76EE\u6807\u4E0A\u9650 ${config.leadMining.maxTargetsPerRun} \xB7 \u8BC4\u8BBA\u4E0A\u9650 ${config.leadMining.maxCommentsScan}`);
        await saveLeadState(state);
        await chrome.alarms.create(LEAD_ALARM, { periodInMinutes: 0.5 });
        await leadStep().catch(() => void 0);
        const latest = await getLeadState();
        sendResponse({ ok: true, state: latest?.state, reason: latest?.reason });
        return true;
      }
      case "LEAD_PAUSE": {
        const state = await getLeadState();
        if (state && state.state === "running") {
          state.state = "paused";
          state.reason = "\u7528\u6237\u6682\u505C";
          log(state, "info", "run", "\u4EFB\u52A1\u5DF2\u6682\u505C");
          await saveLeadState(state);
        }
        sendResponse({ ok: true });
        return true;
      }
      case "LEAD_RESUME": {
        const state = await getLeadState();
        if (state && state.state === "paused") {
          state.state = "running";
          state.reason = void 0;
          log(state, "info", "run", "\u4EFB\u52A1\u5DF2\u6062\u590D");
          await saveLeadState(state);
          await leadStep().catch(() => void 0);
        }
        sendResponse({ ok: true });
        return true;
      }
      case "LEAD_STOP": {
        const state = await getLeadState();
        if (state) {
          await finishLeadRun(state, "stopped", "\u7528\u6237\u505C\u6B62");
        }
        sendResponse({ ok: true });
        return true;
      }
      case "LEAD_TICK": {
        await leadStep();
        sendResponse({ ok: true });
        return true;
      }
      case "LEAD_GET_STATUS": {
        const state = await getLeadState();
        const tab = await leadTab();
        sendResponse({
          state: state?.state ?? "idle",
          reason: state?.reason,
          summary: state?.summary ?? {},
          events: state?.events ?? [],
          tabActive: Boolean(tab?.active)
        });
        return true;
      }
      case "LEAD_LIST": {
        sendResponse({ leads: await store.list(200) });
        return true;
      }
      case "LEAD_EXPORT": {
        sendResponse({ json: await store.exportJson() });
        return true;
      }
      default:
        return false;
    }
  }
  function onLeadAlarm(alarm) {
    if (alarm.name === LEAD_ALARM) void leadStep();
  }

  // src/reporter/schema.ts
  var REPORT_SCHEMA_VERSION = 1;
  function emptyOutcomeCounts() {
    return { confirmed: 0, already: 0, unknown: 0, failed: 0 };
  }
  function emptyActionCounts() {
    return {
      like: emptyOutcomeCounts(),
      favorite: emptyOutcomeCounts(),
      follow: emptyOutcomeCounts(),
      comment: { drafted: 0, published: 0 }
    };
  }

  // src/reporter/build.ts
  var CONFIG_WHITELIST = [
    "stage",
    "interestTopics",
    "excludeKeywords",
    "maxCardsPerSession",
    "scrollPauseMs",
    "actionPauseMs",
    "maxConsecutiveFailures",
    "skipOnFailure",
    "enableExcludeFilter",
    "blockedPostTypes",
    "blockingRiskFlags",
    "favoriteFolder",
    "maxEmptyScrolls"
  ];
  var ACTION_WHITELIST = ["like", "favorite", "follow"];
  function pick(source, keys) {
    const out = {};
    for (const key of keys) {
      const value = source[key];
      if (value !== void 0) out[key] = value;
    }
    return out;
  }
  function channelSnapshot(config) {
    const snapshot = pick(config, CONFIG_WHITELIST);
    const actions = config.actions;
    if (actions) {
      const safeActions = {};
      for (const action of ACTION_WHITELIST) {
        if (actions[action]) safeActions[action] = pick(actions[action], ["enabled", "dailyLimit", "cooldownMs"]);
      }
      if (actions.comment) safeActions.comment = pick(actions.comment, ["dailyLimit"]);
      snapshot.actions = safeActions;
    }
    const thresholds = config.thresholds;
    if (thresholds) snapshot.thresholds = pick(thresholds, ["like", "favorite", "follow", "draftComment"]);
    return snapshot;
  }
  function buildReport(options) {
    const { summary, config } = options;
    const actions = options.actionRows ?? (options.store ? options.store.listActionsByRun(summary.runId, options.maxActions ?? 5e3) : []);
    const actionCounts = emptyActionCounts();
    const events = [];
    for (const row of actions) {
      const action = String(row.action ?? "");
      const outcome = String(row.outcome ?? "");
      const postHash = String(row.text_hash ?? row.textHash ?? row.postHash ?? "").trim();
      const createdAt = String(row.created_at ?? row.createdAt ?? "").trim();
      if (!postHash || postHash === "undefined" || !createdAt || createdAt === "undefined") continue;
      if (action === "comment") {
        if (outcome === "confirmed" || outcome === "already") actionCounts.comment.published += 1;
      } else if (action in actionCounts) {
        const bucket = actionCounts[action];
        if (outcome in bucket) bucket[outcome] += 1;
      }
      const failureReason = row.failure_reason ?? row.failureReason;
      events.push({
        postHash,
        action,
        outcome,
        createdAt,
        failureReason: failureReason == null ? null : String(failureReason)
      });
    }
    return {
      schemaVersion: REPORT_SCHEMA_VERSION,
      runId: summary.runId,
      client: options.client ?? { type: "node", version: "0.1.0" },
      account: { platform: "xhs", accountId: options.accountId, label: options.accountLabel ?? null },
      device: { name: options.deviceName ?? null },
      stage: Number(config.stage ?? 3),
      status: options.status,
      startedAt: summary.startedAt,
      finishedAt: summary.finishedAt ?? null,
      timezone: options.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
      summary: {
        cardsScanned: summary.cardsScanned,
        cardsSkippedDuplicate: summary.cardsSkippedDuplicate,
        cardsSkippedExcluded: summary.cardsSkippedExcluded,
        decisionsMade: summary.decisionsMade,
        actionsConfirmed: summary.actionsConfirmed,
        actionsUnknown: summary.actionsUnknown,
        actionsFailed: summary.actionsFailed,
        draftsCreated: summary.draftsCreated
      },
      actionCounts,
      actions: events,
      configSnapshot: channelSnapshot(config)
    };
  }

  // extension/src/background/index.ts
  var store2 = new IDBAuditStore();
  var ALARM = "xhs-step";
  var running = false;
  async function saveStepState2(state) {
    const current = await getState().catch(() => null);
    if (!current || current.state !== "running") return false;
    await saveState(state);
    return true;
  }
  function log2(state, level, type, message, data) {
    const event = { at: nowIso(), level, type, message, data };
    state.events = [...state.events, event].slice(-150);
    console.log(`[${level}] ${message}`);
  }
  async function activeTab() {
    const tabs = await chrome.tabs.query({ url: "https://www.xiaohongshu.com/*" });
    return tabs.find((t) => t.active) ?? tabs[0] ?? null;
  }
  async function send(tabId, msg) {
    return chrome.tabs.sendMessage(tabId, msg);
  }
  function withTimeout2(promise, ms, message) {
    return Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error(message)), ms))
    ]);
  }
  var FAST_TIMEOUT_MS = 8e3;
  var SLOW_TIMEOUT_MS = 6e4;
  var SLOW_MSG_TYPES = /* @__PURE__ */ new Set([
    "EXECUTE_BATCH",
    "EXECUTE_ACTION",
    "EXECUTE_FOLLOW",
    "SELECT_FOLDER",
    "PUBLISH_COMMENT"
  ]);
  function timeoutFor(msg) {
    return SLOW_MSG_TYPES.has(msg.type) ? SLOW_TIMEOUT_MS : FAST_TIMEOUT_MS;
  }
  async function sendC(state, tabId, msg) {
    const timeoutMs = timeoutFor(msg);
    try {
      return await withTimeout2(send(tabId, msg), timeoutMs, `content script \u54CD\u5E94\u8D85\u65F6\uFF08${Math.round(timeoutMs / 1e3)}s\uFF09`);
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      const hint = reason.includes("Receiving end does not exist") || reason.includes("Could not establish connection") ? "\u672A\u68C0\u6D4B\u5230\u5185\u5BB9\u811A\u672C\uFF0C\u8BF7\u5237\u65B0\u5C0F\u7EA2\u4E66\u6807\u7B7E\u9875\u540E\u91CD\u8BD5" : reason;
      await pauseWithNotify2(state, `\u4E0E\u9875\u9762\u901A\u4FE1\u5931\u8D25\uFF1A${hint}`);
      log2(state, "error", "content", state.reason);
      await saveStepState2(state);
      throw new Error(state.reason);
    }
  }
  function buildAI(config) {
    if (config.task.stage < 2) return null;
    const key = config.ai.apiKey ?? "";
    if (!key) return null;
    return new AIClient({
      baseUrl: config.ai.baseUrl,
      model: config.ai.model,
      apiKey: key,
      timeoutMs: config.ai.timeoutMs,
      maxRetries: config.ai.maxRetries,
      extraBody: config.ai.extraBody,
      sendTemperature: config.ai.sendTemperature,
      draftMaxLength: config.ai.draftMaxLength
    });
  }
  async function step() {
    if (running) return;
    running = true;
    try {
      const state = await getState();
      if (!state || state.state !== "running") return;
      const config = await getConfig();
      await store2.refreshCounters();
      const policy = new PolicyEngine(config, store2);
      const tab = await activeTab();
      if (!tab?.id) {
        log2(state, "warn", "tab", "\u672A\u627E\u5230\u5C0F\u7EA2\u4E66\u6807\u7B7E\u9875\uFF0C\u4EFB\u52A1\u6682\u505C");
        await pauseWithNotify2(state, "\u8BF7\u6253\u5F00\u5E76\u505C\u7559\u5728\u4E00\u4E2A\u5C0F\u7EA2\u4E66\u6807\u7B7E\u9875");
        await saveStepState2(state);
        return;
      }
      void flushReporting().catch(() => void 0);
      if (!state.dedupSynced) {
        state.dedupSynced = true;
        await saveStepState2(state);
        await syncInteractionsAtStart(state);
        await saveStepState2(state);
      }
      const { state: pageState } = await sendC(state, tab.id, { type: "DETECT_STATE" });
      if (pageState === "captcha" || pageState === "login") {
        log2(state, "warn", "pause", `\u9875\u9762\u72B6\u6001 ${pageState}\uFF0C\u4EFB\u52A1\u6682\u505C\u7B49\u5F85\u4EBA\u5DE5\u5904\u7406`);
        await pauseWithNotify2(state, pageState === "captcha" ? "\u51FA\u73B0\u5B89\u5168\u9A8C\u8BC1\uFF0C\u8BF7\u4EBA\u5DE5\u5904\u7406\u540E\u6062\u590D" : "\u767B\u5F55\u5931\u6548\uFF0C\u8BF7\u624B\u52A8\u767B\u5F55\u540E\u6062\u590D");
        await saveStepState2(state);
        return;
      }
      if (pageState !== "feed" && pageState !== "detail" && pageState !== "author_page") {
        log2(state, "warn", "page", `\u672A\u77E5\u9875\u9762\u72B6\u6001 ${pageState}\uFF0C\u8FD4\u56DE\u4FE1\u606F\u6D41`);
        await send(tab.id, { type: "NAVIGATE_BACK" }).catch(() => void 0);
        await saveStepState2(state);
        return;
      }
      if (pageState === "author_page" && state.pendingFollow) {
        await handlePendingFollow(state, tab.id);
        return;
      }
      if (state.activeAction?.done) {
        await send(tab.id, { type: "NAVIGATE_BACK" }).catch(() => void 0);
        state.activeAction = void 0;
        log2(state, "info", "nav", "\u5DF2\u8FD4\u56DE\u4FE1\u606F\u6D41\uFF0C\u7EE7\u7EED\u6D4F\u89C8");
        await saveStepState2(state);
        return;
      }
      if (state.activeAction) {
        if (pageState === "author_page" && state.pendingFollow) {
          await handlePendingFollow(state, tab.id);
          return;
        }
        if (pageState !== "detail") {
          const href = state.activeAction.noteHref;
          if (!href) {
            log2(state, "warn", "action", `\u5E16\u5B50\u65E0\u94FE\u63A5\uFF0C\u8DF3\u8FC7\u6279\u6B21\uFF1A\u300C${truncate(state.activeAction.title, 25)}\u300D`);
            state.activeAction = void 0;
            await saveStepState2(state);
            return;
          }
          const openResult = await sendC(state, tab.id, {
            type: "OPEN_NOTE",
            href,
            title: state.activeAction.title
          });
          if (!openResult.ok) {
            log2(state, "warn", "nav", `\u6253\u5F00\u5E16\u5B50\u5931\u8D25\uFF1A${openResult.reason ?? "\u672A\u77E5\u539F\u56E0"}\uFF0C\u8DF3\u8FC7\u6279\u6B21`);
            state.activeAction = void 0;
            await saveStepState2(state);
            return;
          }
          if (openResult.opened !== false) {
            log2(state, "info", "nav", `\u5DF2\u6253\u5F00\u5E16\u5B50\u8BE6\u60C5\uFF0C\u51C6\u5907\u6267\u884C ${state.activeAction.actions.map((a) => a.action).join("\u2192")}`);
          }
          await saveStepState2(state);
          return;
        }
        await executeBatchInDetail(state, config, tab.id);
        return;
      }
      if (state.pendingActions?.length) {
        const first = state.pendingActions[0];
        const batch = state.pendingActions.filter((a) => a.cardHash === first.cardHash);
        state.pendingActions = state.pendingActions.filter((a) => a.cardHash !== first.cardHash);
        const mapped = batch.map((a) => ({
          action: a.commentText ? "comment" : a.action,
          text: a.commentText
        }));
        const deduped = mapped.filter((a, i) => mapped.findIndex((b) => b.action === a.action) === i);
        state.activeAction = {
          ...first,
          actions: deduped
        };
        log2(state, "info", "action", `\u51C6\u5907\u6253\u5F00\u5E16\u5B50\u6267\u884C\uFF1A${state.activeAction.actions.map((a) => a.action).join("\u2192")}\u300C${truncate(state.activeAction.title, 25)}\u300D`);
        await saveStepState2(state);
        return;
      }
      if (pageState !== "feed") {
        await send(tab.id, { type: "NAVIGATE_BACK" }).catch(() => void 0);
        log2(state, "info", "nav", "\u5DF2\u8FD4\u56DE\u4FE1\u606F\u6D41");
        await saveStepState2(state);
        return;
      }
      if (state.queue.length === 0) {
        if (state.summary.cardsScanned >= config.task.maxCardsPerSession) {
          state.state = "finished";
          log2(state, "info", "run", `\u5DF2\u626B\u63CF ${state.summary.cardsScanned} \u5F20\u5361\u7247\uFF0C\u8FBE\u5230\u914D\u7F6E\u6570\u91CF\uFF0C\u4EFB\u52A1\u7ED3\u675F`);
          await saveStepState2(state);
          await store2.finishRun(state.runId, state.summary);
          await reportRun(state, config, "finished");
          await pushNotify(state, "finished", `\u5DF2\u626B\u63CF ${state.summary.cardsScanned} \u5F20\u5361\u7247\uFF0C\u8FBE\u5230\u914D\u7F6E\u6570\u91CF`);
          return;
        }
        const result = await sendC(state, tab.id, { type: "COLLECT_CARDS" });
        let newCards = 0;
        for (const card2 of result.cards) {
          const hash = postTextHash(card2);
          if (state.processed.includes(hash)) continue;
          state.processed.push(hash);
          state.queue.push({ cardHash: hash, noteHref: card2.noteHref });
          state.cardsCache ??= {};
          state.cardsCache[hash] = card2;
          newCards += 1;
        }
        if (newCards === 0) {
          state.emptyScrolls = (state.emptyScrolls ?? 0) + 1;
          const maxEmptyScrolls = config.task.maxEmptyScrolls;
          const diagnosis = `DOM\u5361\u7247=${result.totalCards}\uFF0C\u89E3\u6790\u6210\u529F=${result.cards.length}\uFF0C\u89E3\u6790\u5931\u8D25=${result.failedParses}\uFF0C\u65B0\u589E=${newCards}\uFF0C\u9875\u9762\u72B6\u6001=${result.pageState}`;
          if (state.emptyScrolls >= maxEmptyScrolls) {
            log2(state, "info", "run", `\u8FDE\u7EED${maxEmptyScrolls}\u6B21\u6EDA\u52A8\u65E0\u65B0\u5361\u7247\uFF08${diagnosis}\uFF09\uFF0C\u4EFB\u52A1\u7ED3\u675F`);
            state.state = "finished";
            await saveStepState2(state);
            await store2.finishRun(state.runId, state.summary);
            await reportRun(state, config, "finished");
            await pushNotify(state, "finished", "\u4FE1\u606F\u6D41\u5DF2\u65E0\u65B0\u5361\u7247");
            return;
          }
          log2(state, "info", "feed", `\u672C\u5C4F\u65E0\u65B0\u5361\u7247\uFF0C\u6EDA\u52A8\u52A0\u8F7D\u4E0B\u4E00\u5C4F\uFF08${state.emptyScrolls}/${maxEmptyScrolls}\uFF09\uFF1B${diagnosis}`);
          await sendC(state, tab.id, { type: "SCROLL_ONCE", pauseMs: config.task.scrollPauseMs });
        } else {
          state.emptyScrolls = 0;
        }
        await saveStepState2(state);
        return;
      }
      const item = state.queue.shift();
      const card = state.cardsCache?.[item.cardHash];
      if (!card) {
        await saveStepState2(state);
        return;
      }
      state.summary.cardsScanned += 1;
      if (state.summary.cardsScanned >= config.task.maxCardsPerSession) {
        state.state = "finished";
        log2(state, "info", "run", `\u5DF2\u626B\u63CF ${state.summary.cardsScanned} \u5F20\u5361\u7247\uFF0C\u8FBE\u5230\u914D\u7F6E\u6570\u91CF\uFF0C\u4EFB\u52A1\u7ED3\u675F`);
        await saveStepState2(state);
        await store2.finishRun(state.runId, state.summary);
        await reportRun(state, config, "finished");
        await pushNotify(state, "finished", `\u5DF2\u626B\u63CF ${state.summary.cardsScanned} \u5F20\u5361\u7247\uFF0C\u8FBE\u5230\u914D\u7F6E\u6570\u91CF`);
        return;
      }
      await saveStepState2(state);
      if (config.dedup.enabled) {
        const postKey = postKeyOf(card, item.cardHash);
        if (await store2.hasInteracted(postKey)) {
          state.summary.cardsSkippedDuplicate += 1;
          log2(state, "info", "filter", `\u5DF2\u4E92\u52A8\u8FC7\uFF0C\u8DF3\u8FC7\uFF1A${truncate(card.title, 30)}`, { postKey });
          await saveStepState2(state);
          return;
        }
      }
      const isNew = await store2.registerPost(card, item.cardHash);
      if (!isNew) {
        state.summary.cardsSkippedDuplicate += 1;
        log2(state, "info", "filter", `\u8DF3\u8FC7\u91CD\u590D\u5361\u7247\uFF1A${truncate(card.title, 30)}`);
        await saveStepState2(state);
        return;
      }
      const prefilter = policy.prefilter(card);
      if (prefilter.blocked) {
        state.summary.cardsSkippedExcluded += 1;
        await store2.updatePostStatus(item.cardHash, "excluded");
        log2(state, "info", "filter", `\u8DF3\u8FC7\u300C${truncate(card.title, 30)}\u300D\uFF1A${prefilter.reason}`);
        await saveStepState2(state);
        return;
      }
      if (config.task.stage === 1) {
        log2(state, "info", "probe", `\u5019\u9009\uFF1A${truncate(card.title, 50)} @${card.authorName}`, { href: card.noteHref });
        await saveStepState2(state);
        return;
      }
      const ai = buildAI(config);
      if (!ai) {
        log2(state, "warn", "ai", "\u672A\u914D\u7F6E API \u5BC6\u94A5\uFF0C\u9636\u6BB5 2/3 \u65E0\u6CD5\u5224\u5B9A");
        await pauseWithNotify2(state, "\u8BF7\u5728 side panel \u914D\u7F6E API \u5BC6\u94A5");
        await saveStepState2(state);
        return;
      }
      let decision;
      try {
        let image;
        let visionBytes = 0;
        if (config.ai.enableVision && card.coverUrl) {
          const fetched = await send(tab.id, { type: "FETCH_IMAGE", url: card.coverUrl }).catch(() => null);
          if (fetched?.dataUrl) {
            image = { url: fetched.dataUrl };
            visionBytes = fetched.bytes ?? 0;
            log2(state, "info", "vision", `\u5C01\u9762\u56FE\u5DF2\u52A0\u8F7D\u5E76\u538B\u7F29\uFF1A${(visionBytes / 1024).toFixed(1)} KB\uFF0C\u968F\u6807\u9898\u4E00\u8D77\u53D1\u7ED9\u6A21\u578B`);
          } else {
            log2(state, "info", "vision", `\u5C01\u9762\u56FE\u83B7\u53D6\u5931\u8D25\uFF0C\u672C\u6B21\u4EC5\u7528\u6807\u9898/\u6458\u8981\u5224\u65AD\uFF1A${card.coverUrl.slice(0, 80)}`);
          }
        } else if (!config.ai.enableVision) {
          log2(state, "info", "vision", "\u56FE\u7247\u8BC6\u522B\u5DF2\u5173\u95ED\uFF0C\u672C\u6B21\u4EC5\u7528\u6587\u672C\u5224\u65AD");
        } else {
          log2(state, "info", "vision", "\u8BE5\u5361\u7247\u65E0\u5C01\u9762\u56FE\uFF0C\u672C\u6B21\u4EC5\u7528\u6587\u672C\u5224\u65AD");
        }
        const started = Date.now();
        decision = await ai.decide(card, config.task.interestTopics, image);
        const elapsed = Date.now() - started;
        state.summary.decisionsMade += 1;
        await store2.saveDecision(state.runId, item.cardHash, config.ai.model, PROMPT_VERSION, decision);
        log2(state, "info", "vision", image ? `\u56FE\u50CF\u5206\u6790\u5B8C\u6210\uFF08${elapsed}ms\uFF09\xB7 \u6A21\u578B\u8BC6\u522B\u4E3B\u9898\uFF1A${decision.topics.join("\u3001") || "\u65E0"} \xB7 ${decision.reason}` : `\u6587\u672C\u5206\u6790\u5B8C\u6210\uFF08${elapsed}ms\uFF09\xB7 ${decision.reason}`);
        log2(state, "info", "decision", `\u300C${truncate(card.title, 30)}\u300D\u76F8\u5173 ${decision.relevance_score.toFixed(2)} / \u7F6E\u4FE1 ${decision.confidence.toFixed(2)} \u2192 ${decision.suggested_actions.join(",") || "\u65E0"}`);
        await saveStepState2(state);
      } catch (err) {
        if (err instanceof AIError && err.kind === "rate_limit") {
          await pauseWithNotify2(state, "AI \u89E6\u53D1\u9650\u901F\u6216\u65E5\u9650\u989D");
        }
        log2(state, "error", "ai", `AI \u5224\u5B9A\u5931\u8D25\uFF1A${err.message}`);
        await saveStepState2(state);
        return;
      }
      const verdict = policy.evaluate(decision);
      for (const r of verdict.rejected) {
        log2(state, "info", "policy", `\u62D2\u7EDD ${r.action}\uFF1A${r.reason}`);
      }
      if (policy.canDraftComment(decision) && decision.comment_draft) {
        await store2.saveDraft(state.runId, item.cardHash, card.title, card.noteHref, decision.comment_draft);
        state.summary.draftsCreated += 1;
        log2(state, "info", "draft", `\u751F\u6210\u8349\u7A3F\uFF1A${truncate(decision.comment_draft, 40)}`);
      }
      state.pendingActions ??= [];
      state.pendingActions.push(...verdict.approved.map((action) => ({
        action,
        cardHash: item.cardHash,
        title: card.title,
        authorName: card.authorName,
        authorHref: card.authorHref,
        noteHref: card.noteHref,
        noteId: card.noteId ?? null
      })));
      if (config.ai.autoComment && config.task.stage === 3 && card.noteHref && policy.canDraftComment(decision) && decision.comment_draft) {
        state.pendingActions.push({
          action: "like",
          // 占位：执行时以 commentText 判定为评论动作
          cardHash: item.cardHash,
          title: card.title,
          authorName: card.authorName,
          authorHref: card.authorHref,
          noteHref: card.noteHref,
          noteId: card.noteId ?? null,
          commentText: decision.comment_draft
        });
        log2(state, "warn", "comment", "\u81EA\u52A8\u8BC4\u8BBA\u5DF2\u5F00\u542F\uFF1A\u5C06\u6253\u5F00\u5E16\u5B50\u8BE6\u60C5\u9875\u53D1\u5E03\u8BC4\u8BBA\uFF08\u8BF7\u786E\u8BA4\u5E73\u53F0\u653F\u7B56\u5141\u8BB8\uFF09");
      }
      if (state.pendingActions.length) {
        log2(state, "info", "action", `\u5DF2\u5165\u961F\u52A8\u4F5C\uFF1A${state.pendingActions.map((a) => a.commentText ? "comment" : a.action).join("\u3001")}`);
        await saveStepState2(state);
      }
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      const state = await getState().catch(() => null);
      if (state && state.state === "running") {
        await pauseWithNotify2(state, `\u6267\u884C\u5F02\u5E38\uFF1A${reason}`);
        log2(state, "error", "run", state.reason);
        await saveStepState2(state).catch(() => void 0);
      }
      console.error("[step] \u672A\u6355\u83B7\u5F02\u5E38", err);
    } finally {
      running = false;
      const latest = await getState().catch(() => null);
      const cfg = await getConfig().catch(() => null);
      if (latest?.state === "running" && cfg) {
        const delay = Math.max(500, cfg.task.actionPauseMs);
        setTimeout(() => {
          void step();
        }, delay);
      }
    }
  }
  async function executeBatchInDetail(state, config, tabId) {
    const task = state.activeAction;
    if (!task) return;
    const actions = task.actions?.length ? task.actions : [{ action: task.commentText ? "comment" : task.action, text: task.commentText }];
    const pending2 = actions;
    const result = await sendC(state, tabId, {
      type: "EXECUTE_BATCH",
      actions: pending2,
      title: task.title,
      authorName: task.authorName,
      comment: config.ai.autoComment && config.task.stage === 3
    }).catch(async (err) => {
      if (config.task.skipOnFailure) {
        log2(state, "warn", "action", `\u6279\u6B21\u6267\u884C\u5F02\u5E38\uFF0C\u5DF2\u5F00\u542F\u300C\u51FA\u9519\u8DF3\u8FC7\u300D\uFF1A\u8DF3\u8FC7\u8BE5\u5E16\u5B50\u7EE7\u7EED\uFF08${err instanceof Error ? err.message : String(err)}\uFF09`);
        state.state = "running";
        state.reason = void 0;
        state.activeAction.done = true;
        await saveStepState2(state);
        return { results: [] };
      }
      throw err;
    });
    for (const item of result.results ?? []) {
      const action = item.action;
      const r = item.result ?? {};
      if (action === "comment") {
        if (r.ok) {
          state.summary.commentsPublished += 1;
          await store2.saveComment(state.runId, task.cardHash, "confirmed");
          log2(state, "action", "comment", `\u8BC4\u8BBA\u5DF2\u53D1\u5E03\uFF1A${truncate(pending2.find((a) => a.action === "comment")?.text ?? "", 30)}`);
        } else {
          log2(state, "error", "comment", `\u8BC4\u8BBA\u53D1\u5E03\u5931\u8D25\uFF1A${r.reason ?? "\u672A\u77E5\u539F\u56E0"}`);
          if (config.task.skipOnFailure) {
            log2(state, "warn", "comment", "\u5DF2\u5F00\u542F\u300C\u51FA\u9519\u8DF3\u8FC7\u300D\uFF1A\u8DF3\u8FC7\u8BE5\u5E16\u5B50\u7EE7\u7EED\u6267\u884C");
          } else {
            await pauseWithNotify2(state, `\u81EA\u52A8\u8BC4\u8BBA\u5931\u8D25\uFF1A${r.reason ?? "\u672A\u77E5\u539F\u56E0"}\uFF0C\u8BF7\u4EBA\u5DE5\u68C0\u67E5\u540E\u6062\u590D`);
          }
        }
        continue;
      }
      if (action === "follow") {
        const outcome2 = r.outcome ?? "failed";
        if (outcome2 === "confirmed") {
          state.summary.actionsConfirmed += 1;
          state.summary.followConfirmed += 1;
          log2(state, "action", "follow", `\u5173\u6CE8\u6210\u529F${r.diag ? ` \xB7 ${r.diag}` : ""}`);
        } else if (outcome2 === "unknown") {
          state.summary.actionsUnknown += 1;
          log2(state, "warn", "follow", "\u5173\u6CE8\u7ED3\u679C\u4E0D\u786E\u5B9A\uFF0C\u8BF7\u4EBA\u5DE5\u786E\u8BA4");
        } else if (outcome2 !== "already") {
          log2(state, "warn", "action", `\u5173\u6CE8\u5931\u8D25\uFF1A${r.failureReason ?? "\u672A\u77E5\u539F\u56E0"}`);
        }
        await store2.saveAction(state.runId, task.cardHash, "follow", outcome2, null, null, r.failureReason);
        await saveStepState2(state);
        continue;
      }
      const outcome = r.outcome ?? "failed";
      await store2.saveAction(state.runId, task.cardHash, action, outcome, r.stateBefore ?? null, r.stateAfter ?? null, r.failureReason);
      log2(
        state,
        outcome === "confirmed" ? "action" : "warn",
        "action",
        `${action} \u6267\u884C\u7ED3\u679C=${outcome} \u524D=${r.stateBefore ?? "?"} \u540E=${r.stateAfter ?? "?"}${r.diag ? ` \xB7 ${r.diag}` : ""}`
      );
      if (outcome === "confirmed") {
        state.summary.actionsConfirmed += 1;
        if (action === "like") state.summary.likeConfirmed += 1;
        else if (action === "favorite") state.summary.favoriteConfirmed += 1;
        if (action === "favorite") {
          const selected = await sendC(state, tabId, { type: "SELECT_FOLDER", folder: config.task.favoriteFolder });
          if (selected.ok) {
            log2(state, "info", "favorite", `\u5DF2\u9009\u62E9\u6536\u85CF\u5939\u300C${config.task.favoriteFolder}\u300D`);
          } else {
            log2(state, "info", "favorite", "\u672A\u51FA\u73B0\u53EF\u9009\u62E9\u7684\u6536\u85CF\u5939\u5F39\u7A97\uFF0C\u6536\u85CF\u5DF2\u5B8C\u6210");
          }
        }
      } else if (outcome === "unknown") {
        state.summary.actionsUnknown += 1;
        if (config.task.skipOnFailure) {
          log2(state, "warn", "action", `${action} \u7ED3\u679C\u672A\u77E5\uFF0C\u5DF2\u5F00\u542F\u300C\u51FA\u9519\u8DF3\u8FC7\u300D\uFF1A\u8DF3\u8FC7\u8BE5\u5E16\u5B50\u7EE7\u7EED`);
        } else {
          await pauseWithNotify2(state, `${action} \u7ED3\u679C\u4E0D\u786E\u5B9A\uFF0C\u8BF7\u4EBA\u5DE5\u786E\u8BA4\u540E\u6062\u590D`);
          log2(state, "warn", "action", `${action} \u7ED3\u679C\u672A\u77E5\uFF0C\u4EFB\u52A1\u6682\u505C`);
        }
      } else if (outcome === "failed") {
        state.summary.actionsFailed += 1;
        log2(state, "error", "action", `${action} \u5931\u8D25\uFF1A${r.failureReason}`);
        if (config.task.skipOnFailure) log2(state, "warn", "action", "\u5DF2\u5F00\u542F\u300C\u51FA\u9519\u8DF3\u8FC7\u300D\uFF1A\u8DF3\u8FC7\u8BE5\u5E16\u5B50\u7EE7\u7EED\u6267\u884C");
      }
      await saveStepState2(state);
    }
    state.activeAction.done = true;
    await recordBatchInteraction(state, task, result.results ?? []);
    log2(state, "info", "action", `\u6279\u6B21\u6267\u884C\u5B8C\u6210\uFF1A${actions.map((a) => a.action).join("\u2192")}\u300C${truncate(task.title, 25)}\u300D`);
    await saveStepState2(state);
  }
  async function recordBatchInteraction(state, task, results) {
    const done = {};
    for (const item of results) {
      const r = item.result ?? {};
      if (item.action === "comment") {
        if (r.ok) done.comment = true;
      } else if (r.outcome === "confirmed" || r.outcome === "already") {
        done[item.action] = true;
      }
    }
    if (!Object.keys(done).length) return;
    try {
      const postKey = postKeyOf({ noteHref: task.noteHref, noteId: task.noteId ?? noteIdFromHref(task.noteHref) }, task.cardHash);
      const record = await store2.recordPostInteraction({
        postKey,
        noteId: task.noteId ?? noteIdFromHref(task.noteHref),
        title: task.title,
        authorName: task.authorName,
        noteHref: task.noteHref,
        actions: done
      });
      log2(state, "info", "dedup", `\u5DF2\u8BB0\u5F55\u4E92\u52A8\uFF1A${postKey}\uFF08${Object.keys(done).join("/")}\uFF09`);
      const config = await getConfig();
      if (config.dedup.enabled) {
        const rc = reportingConfig2(config);
        if (rc) {
          const pushed = await pushInteractions(rc, [record], config.dedup.endpoint || void 0);
          if (pushed.ok) {
            await store2.markInteractionSynced(postKey);
            log2(state, "info", "dedup", "\u4E92\u52A8\u8BB0\u5F55\u5DF2\u540C\u6B65\u5230\u670D\u52A1\u5668");
          } else {
            log2(state, "warn", "dedup", `\u4E92\u52A8\u8BB0\u5F55\u540C\u6B65\u5931\u8D25\uFF08\u4FDD\u7559\u672C\u5730\u8BB0\u5F55\uFF0C\u4E0B\u6B21\u4EFB\u52A1\u5F00\u59CB\u8865\u62A5\uFF09\uFF1A${pushed.error ?? "\u672A\u77E5\u9519\u8BEF"}`);
          }
        }
      }
    } catch (err) {
      log2(state, "warn", "dedup", `\u4E92\u52A8\u8BB0\u5F55\u5199\u5165\u5931\u8D25\uFF08\u4E0D\u5F71\u54CD\u4EFB\u52A1\uFF09\uFF1A${err.message}`);
    }
  }
  function reportingConfig2(config) {
    const { reporting } = config;
    if (!reporting.endpoint || !reporting.token) return null;
    return {
      endpoint: reporting.endpoint,
      token: reporting.token,
      accountId: reporting.accountId,
      accountLabel: reporting.accountLabel,
      deviceName: reporting.deviceName,
      timeoutMs: reporting.timeoutMs
    };
  }
  async function reportRun(state, config, status) {
    const rc = reportingConfig2(config);
    if (!rc) {
      log2(state, "info", "report", "\u672A\u914D\u7F6E\u4E0A\u62A5\u5730\u5740\u6216 token\uFF0C\u8DF3\u8FC7\u6570\u636E\u4E0A\u62A5");
      return;
    }
    try {
      const rows = await store2.listActionsByRun?.(state.runId) ?? [];
      const report = buildReport({
        actionRows: rows,
        summary: { ...state.summary, runId: state.runId, startedAt: state.startedAt, finishedAt: (/* @__PURE__ */ new Date()).toISOString() },
        status,
        accountId: rc.accountId,
        accountLabel: rc.accountLabel || null,
        deviceName: rc.deviceName || null,
        config,
        client: { type: "extension", version: chrome.runtime.getManifest?.().version ?? "0.1.0" }
      });
      const counts = report.actionCounts;
      const okCount = (c) => c.confirmed + c.already;
      const detail = [
        `runId=${report.runId}`,
        `\u72B6\u6001=${report.status}`,
        `\u8D26\u53F7=${report.account.accountId}`,
        `\u660E\u7EC6 ${report.actions.length} \u6761`,
        `\u70B9\u8D5E ${okCount(counts.like)}\uFF08\u786E\u8BA4 ${counts.like.confirmed}/\u5DF2\u5B58\u5728 ${counts.like.already}/\u5931\u8D25 ${counts.like.failed}\uFF09`,
        `\u6536\u85CF ${okCount(counts.favorite)}\uFF08\u786E\u8BA4 ${counts.favorite.confirmed}/\u5DF2\u5B58\u5728 ${counts.favorite.already}/\u5931\u8D25 ${counts.favorite.failed}\uFF09`,
        `\u5173\u6CE8 ${okCount(counts.follow)}\uFF08\u786E\u8BA4 ${counts.follow.confirmed}/\u5DF2\u5B58\u5728 ${counts.follow.already}/\u5931\u8D25 ${counts.follow.failed}\uFF09`,
        `\u8BC4\u8BBA\u8349\u7A3F ${counts.comment.drafted}/\u5DF2\u53D1\u5E03 ${counts.comment.published}`
      ].join(" \xB7 ");
      log2(state, "info", "report", `\u51C6\u5907\u4E0A\u62A5\u5230 ${rc.endpoint}\uFF1A${detail}`);
      const result = await submit(rc, report);
      if (result.ok) {
        log2(state, "info", "report", `\u4E0A\u62A5\u6210\u529F\uFF08HTTP ${result.status ?? 200}\uFF09\uFF1A\u540E\u53F0\u5DF2\u8BB0\u5F55 runId=${report.runId}`);
      } else {
        log2(state, "warn", "report", `\u4E0A\u62A5\u5931\u8D25\uFF1A${result.error ?? "\u672A\u77E5\u9519\u8BEF"}\uFF1B\u6570\u636E\u5DF2\u5B58\u5165\u672C\u5730 outbox\uFF0C\u7A0D\u540E\u81EA\u52A8\u8865\u62A5`);
      }
    } catch (err) {
      log2(state, "error", "report", `\u4E0A\u62A5\u8FC7\u7A0B\u51FA\u9519\uFF08\u4E0D\u5F71\u54CD\u4EFB\u52A1\u7ED3\u679C\uFF09\uFF1A${err.message}`);
    }
    await saveState(state);
  }
  async function flushReporting() {
    const rc = reportingConfig2(await getConfig());
    if (!rc) return;
    await flush(rc);
  }
  async function syncInteractionsAtStart(state) {
    try {
      const config = await getConfig();
      if (!config.dedup.enabled) return;
      const rc = reportingConfig2(config);
      if (!rc) return;
      const endpoint = config.dedup.endpoint || void 0;
      const unsynced = await store2.listUnsyncedInteractions();
      if (unsynced.length) {
        const pushed = await pushInteractions(rc, unsynced, endpoint);
        if (pushed.ok) {
          for (const record of unsynced) await store2.markInteractionSynced(record.postKey);
          log2(state, "info", "dedup", `\u8865\u62A5 ${unsynced.length} \u6761\u672A\u540C\u6B65\u4E92\u52A8\u8BB0\u5F55`);
        } else {
          log2(state, "warn", "dedup", `\u8865\u62A5\u4E92\u52A8\u8BB0\u5F55\u5931\u8D25\uFF08\u4E0D\u5F71\u54CD\u4EFB\u52A1\uFF09\uFF1A${pushed.error ?? "\u672A\u77E5\u9519\u8BEF"}`);
        }
      }
      const keys = state.queue.map((q) => postKeyOf({ noteHref: q.noteHref }, q.cardHash)).slice(0, 500);
      if (keys.length) {
        const remote = await checkRemote(rc, keys, endpoint);
        if (remote.ok && remote.done && Object.keys(remote.done).length) {
          const added = await store2.mergeRemoteInteractions(remote.done);
          log2(state, "info", "dedup", `\u670D\u52A1\u5668\u5DF2\u6709 ${Object.keys(remote.done).length} \u4E2A\u5E16\u5B50\u4E92\u52A8\u8BB0\u5F55\uFF0C\u672C\u5730\u65B0\u589E ${added} \u6761`);
        } else if (!remote.ok) {
          log2(state, "warn", "dedup", `\u62C9\u53D6\u670D\u52A1\u5668\u4E92\u52A8\u8BB0\u5F55\u5931\u8D25\uFF0C\u672C\u8F6E\u53EA\u6309\u672C\u5730\u53BB\u91CD\uFF1A${remote.error ?? "\u672A\u77E5\u9519\u8BEF"}`);
        }
      }
    } catch (err) {
      log2(state, "warn", "dedup", `\u4E92\u52A8\u8BB0\u5F55\u540C\u6B65\u51FA\u9519\uFF08\u4E0D\u5F71\u54CD\u4EFB\u52A1\uFF09\uFF1A${err.message}`);
    }
  }
  function summaryForNotify(state) {
    const s = state.summary;
    return {
      \u626B\u63CF: s.cardsScanned,
      \u5224\u5B9A: s.decisionsMade,
      \u70B9\u8D5E: s.likeConfirmed,
      \u6536\u85CF: s.favoriteConfirmed,
      \u5173\u6CE8: s.followConfirmed,
      \u8BC4\u8BBA: s.commentsPublished,
      \u672A\u77E5: s.actionsUnknown,
      \u5931\u8D25: s.actionsFailed
    };
  }
  async function pushNotify(state, status, reason) {
    try {
      const config = await getConfig();
      const result = await notifyTask(config, {
        runId: state.runId,
        taskLabel: "\u4FE1\u606F\u6D41\u4E92\u52A8\u4EFB\u52A1",
        status,
        reason,
        stats: summaryForNotify(state),
        accountLabel: config.reporting.accountLabel || void 0
      });
      if (result.ok) log2(state, "info", "notify", "\u4F01\u4E1A\u5FAE\u4FE1\u63A8\u9001\u6210\u529F");
      else if (!result.skipped) log2(state, "warn", "notify", `\u4F01\u4E1A\u5FAE\u4FE1\u63A8\u9001\u5931\u8D25\uFF1A${result.error}`);
    } catch (err) {
      log2(state, "warn", "notify", `\u4F01\u4E1A\u5FAE\u4FE1\u63A8\u9001\u51FA\u9519\uFF1A${err.message}`);
    }
  }
  async function pauseWithNotify2(state, reason) {
    state.state = "paused";
    state.reason = reason;
    await pushNotify(state, "paused", reason);
  }
  async function handlePendingFollow(state, tabId) {
    if (!state.pendingFollow) return false;
    const result = await sendC(state, tabId, { type: "EXECUTE_FOLLOW", name: state.pendingFollow.name });
    const cardHash = state.pendingFollow.cardHash;
    await store2.saveAction(state.runId, cardHash, "follow", result.outcome, null, null, result.failureReason);
    if (result.outcome === "confirmed") {
      state.summary.actionsConfirmed += 1;
      state.summary.followConfirmed += 1;
    }
    if (result.outcome === "unknown") {
      state.summary.actionsUnknown += 1;
      await pauseWithNotify2(state, "\u5173\u6CE8\u7ED3\u679C\u4E0D\u786E\u5B9A\uFF0C\u8BF7\u4EBA\u5DE5\u786E\u8BA4\u540E\u6062\u590D");
    }
    state.pendingFollow = void 0;
    await send(tabId, { type: "NAVIGATE_BACK" });
    await saveState(state);
    return true;
  }
  chrome.runtime.onInstalled.addListener(() => {
    void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
    void chrome.alarms.create(ALARM, { periodInMinutes: 0.5 });
  });
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === ALARM) void step();
    onLeadAlarm(alarm);
  });
  chrome.runtime.onStartup.addListener(() => {
    void chrome.alarms.create(ALARM, { periodInMinutes: 0.5 });
  });
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    void (async () => {
      try {
        switch (msg.type) {
          case "GET_STATUS": {
            const state = await getState();
            const tab = await activeTab();
            sendResponse({
              state: state?.state ?? "idle",
              reason: state?.reason,
              stage: state?.stage ?? 0,
              summary: state?.summary ?? {},
              totals: await store2.totalsByAction(),
              events: state?.events ?? [],
              tabActive: Boolean(tab?.active)
            });
            break;
          }
          case "GET_CONFIG":
            sendResponse(await getConfig());
            break;
          case "LIST_ACCOUNTS": {
            const config = await getConfig();
            try {
              const response = await fetch(`${config.reporting.endpoint.replace(/\/$/, "")}/api/v1/accounts`, {
                headers: { Authorization: `Bearer ${config.reporting.token}` }
              });
              if (!response.ok) {
                sendResponse({ ok: false, error: `HTTP ${response.status}`, accounts: [] });
                break;
              }
              const data = await response.json();
              sendResponse({ ok: true, accounts: (data.items ?? []).map((a) => ({ id: String(a.id), label: String(a.label) })) });
            } catch (err) {
              sendResponse({ ok: false, error: err.message, accounts: [] });
            }
            break;
          }
          case "SET_CONFIG": {
            const config = await getConfig();
            const patch = msg.config;
            const merged = {
              ...config,
              browser: { ...config.browser, ...patch.browser ?? {} },
              task: { ...config.task, ...patch.task ?? {} },
              ai: { ...config.ai, ...patch.ai ?? {} },
              thresholds: { ...config.thresholds, ...patch.thresholds ?? {} },
              actions: {
                like: { ...config.actions.like, ...patch.actions?.like ?? {} },
                favorite: { ...config.actions.favorite, ...patch.actions?.favorite ?? {} },
                follow: { ...config.actions.follow, ...patch.actions?.follow ?? {} },
                comment: { ...config.actions.comment, ...patch.actions?.comment ?? {} }
              },
              server: { ...config.server, ...patch.server ?? {} },
              dirs: { ...config.dirs, ...patch.dirs ?? {} },
              reporting: { ...config.reporting, ...patch.reporting ?? {} }
            };
            const validated = ConfigSchema.parse(merged);
            await chrome.storage.local.set({ config: validated });
            sendResponse({ ok: true, config: validated });
            break;
          }
          case "START_RUN": {
            const config = await getConfig();
            const tab = await activeTab();
            if (!tab?.id) {
              sendResponse({ ok: false, reason: "\u672A\u627E\u5230\u5C0F\u7EA2\u4E66\u6807\u7B7E\u9875\uFF0C\u8BF7\u5148\u6253\u5F00\u5E76\u767B\u5F55" });
              break;
            }
            try {
              await withTimeout2(send(tab.id, { type: "PING" }), 3e3, "\u5185\u5BB9\u811A\u672C\u54CD\u5E94\u8D85\u65F6");
            } catch {
              sendResponse({ ok: false, reason: "\u672A\u68C0\u6D4B\u5230\u5185\u5BB9\u811A\u672C\uFF0C\u8BF7\u5237\u65B0\u5C0F\u7EA2\u4E66\u6807\u7B7E\u9875\u540E\u518D\u542F\u52A8\uFF08\u6269\u5C55\u521A\u5B89\u88C5/\u66F4\u65B0\u65F6\u9700\u8981\uFF09" });
              break;
            }
            const state = emptyState(config.task.stage);
            state.state = "running";
            log2(state, "info", "run", `\u4EFB\u52A1\u5F00\u59CB\uFF1A\u9636\u6BB5 ${config.task.stage} \xB7 \u5174\u8DA3 ${config.task.interestTopics.join("\u3001")}`);
            await saveState(state);
            await store2.saveRun(state.runId, config.task.stage, state.summary, state.startedAt);
            await chrome.alarms.create(ALARM, { periodInMinutes: 0.5 });
            await step().catch(() => void 0);
            const latest = await getState();
            sendResponse({ ok: true, state: latest?.state, reason: latest?.reason });
            break;
          }
          case "PAUSE_RUN": {
            const state = await getState();
            if (state && state.state === "running") {
              state.state = "paused";
              state.reason = "\u7528\u6237\u6682\u505C";
              await saveState(state);
            }
            sendResponse({ ok: true });
            break;
          }
          case "RESUME_RUN": {
            const state = await getState();
            if (state && state.state === "paused") {
              state.state = "running";
              state.reason = void 0;
              state.pendingActions = [];
              state.activeAction = void 0;
              log2(state, "info", "run", "\u4EFB\u52A1\u5DF2\u6062\u590D");
              await saveState(state);
              await step();
            }
            sendResponse({ ok: true });
            break;
          }
          case "STOP_RUN": {
            const state = await getState();
            if (state) {
              state.state = "stopped";
              state.pendingActions = [];
              state.activeAction = void 0;
              state.queue = [];
              await saveState(state);
              await store2.finishRun(state.runId, state.summary);
              await reportRun(state, await getConfig(), "stopped");
              await pushNotify(state, "stopped", "\u7528\u6237\u624B\u52A8\u505C\u6B62");
            }
            sendResponse({ ok: true });
            break;
          }
          case "LIST_DRAFTS":
            sendResponse({ drafts: await store2.listDrafts() });
            break;
          case "MARK_DRAFT":
            await store2.setDraftStatus(msg.id, msg.status);
            sendResponse({ ok: true });
            break;
          case "EXPORT_AUDIT":
            sendResponse({ json: await store2.exportJson() });
            break;
          case "NOTIFY_TEST": {
            const config = await getConfig();
            if (!config.notify.webhookUrl) {
              sendResponse({ ok: false, error: "\u8BF7\u5148\u586B\u5199 webhook \u5730\u5740" });
              break;
            }
            const result = await notifyTask(config, {
              runId: `test-${Date.now()}`,
              taskLabel: "\u6D4B\u8BD5\u6D88\u606F",
              status: "finished",
              reason: "\u8FD9\u662F\u4E00\u6761\u6D4B\u8BD5\u63A8\u9001\uFF0C\u6536\u5230\u8BF4\u660E webhook \u914D\u7F6E\u6B63\u786E",
              stats: { \u6D4B\u8BD5: "OK" },
              accountLabel: config.reporting.accountLabel || void 0
            });
            sendResponse(result);
            break;
          }
          case "TICK":
            await step();
            sendResponse({ ok: true });
            break;
          default: {
            const handled = await handleLeadMessage(msg, sendResponse);
            if (!handled) sendResponse({ ok: false });
          }
        }
      } catch (err) {
        sendResponse({ ok: false, error: err.message });
      }
    })();
    return true;
  });
  return __toCommonJS(index_exports);
})();
//# sourceMappingURL=background.js.map
