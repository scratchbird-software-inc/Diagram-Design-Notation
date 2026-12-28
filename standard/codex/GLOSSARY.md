# Glossary of element and relation roles

Generated from [role-contracts.json](role-contracts.json) by `project/ddn/packages/profiles/tools/generate.py`; do not edit by hand. Each role has one meaning. For a relation, the meaning says what one drawn connector claims, from its source to its target. The core pattern is the shared contract the role is built on ([CORE.md](CORE.md), [RELATIONS.md](RELATIONS.md)); roles on the same pattern can still mean different things.

586 roles: 393 element roles and 193 relation roles.

## Families

- [Native DDN](#native-ddn)
- [Agent flow](#agent-flow)
- [Analysis](#analysis)
- [ArchiMate](#archimate)
- [BPMN](#bpmn)
- [C4](#c4)
- [Chen ER](#chen-er)
- [CMMN](#cmmn)
- [Data-flow diagram](#data-flow-diagram)
- [Decision rules](#decision-rules)
- [DMN](#dmn)
- [EPC](#epc)
- [Event model](#event-model)
- [Family tree](#family-tree)
- [Fault tree](#fault-tree)
- [Fishbone (cause and effect)](#fishbone-cause-and-effect)
- [Flowchart](#flowchart)
- [Function block diagram](#function-block-diagram)
- [IDEF0](#idef0)
- [Ladder logic](#ladder-logic)
- [Message sequence chart](#message-sequence-chart)
- [Network](#network)
- [Notes](#notes)
- [ORM](#orm)
- [Petri net](#petri-net)
- [Railroad diagram](#railroad-diagram)
- [Requirements](#requirements)
- [SDL](#sdl)
- [SoaML](#soaml)
- [State machine](#state-machine)
- [SysML](#sysml)
- [UAF](#uaf)
- [UML](#uml)
- [Value stream map](#value-stream-map)
- [Wireframe](#wireframe)

## Native DDN

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `activity` | Activity / transformation | A step that does work on data, taking named inputs and turning them into named outputs. | EL17 Activity | 69 |
| `aggregate` | Aggregate definition | In domain-driven design, a cluster of business things that must stay consistent and change together, such as an order and its lines. | EL07 Subject | 70 |
| `api` | Data API / interface | A data API: the agreed way other programs ask for or send data, separate from where it is deployed. | EL16 Resource | 69 |
| `application` | Application / data service | A program or service that creates, uses or looks after data, such as a web shop or billing system. | EL16 Resource | 69 |
| `archive` | Archive dataset | Older data moved aside for long-term keeping, with rules on who may read it and when it is deleted. | EL12 Dataset | 69 |
| `array` | Array / ordered collection | An ordered list of repeated items of one kind, such as the lines of an order, with how many are allowed. | EL09 ValueSchema | 69 |
| `backup` | Backup artifact | A saved copy kept so data can be restored after loss, with rules on what it covers and how long it is kept. | EL16 Resource | 69 |
| `binding` | Representation binding | A link saying how a semantic domain is actually stored on one platform, such as which database type it becomes. | EL50 Binding | 69 |
| `blob` | Blob / binary asset | Binary data, such as an image or a video, stored as raw bytes the system does not look inside. | EL12 Dataset | 69 |
| `bridge` | Bridge representation | In analytics, a linking table used when one fact relates to many members of a dimension, such as an account with several owners. | EL07 Subject | 70 |
| `bucket` | Object-storage bucket | A named container in cloud object storage that holds files; where it physically lives is shown separately. | EL54 Namespace | 69 |
| `cache` | Cache representation | A quick-to-read copy of data kept to save time; it can be thrown away and rebuilt. | EL12 Dataset | 69 |
| `catalog` | Catalog / metastore | A directory that names and describes data sets and where to find them, such as a metastore. | EL54 Namespace | 69 |
| `change` | Change / migration proposal | A proposed change or migration that moves the design from one known state to another. | EL44 Change | 69 |
| `checkpoint` | Checkpoint / progress marker | A saved marker of how far processing has got, so work can resume there; it is not a copy of the data. | EL13 Record | 69 |
| `cloud` | Cloud provider / cloud scope | A cloud provider, or a part of one, where things are hosted. | EL16 Resource | 69 |
| `cloud_account` | Cloud account / subscription | A cloud account or subscription: the billing and admin area that owns cloud resources, with a named owner and rules. | EL16 Resource | 69 |
| `cls` | Classification definition | A sensitivity label for data, such as 'public' or 'confidential', that says how carefully to handle it. | EL07 Subject | 69 |
| `cluster` | Cluster | A group of machines or service copies that work together as one. | EL16 Resource | 69 |
| `collection` | Document collection | In a document database, a named group of documents (records stored as nested data), which may come in several shapes. | EL12 Dataset | 69 |
| `colocation` | Co-location group | A rule that related pieces of data should be stored together on the same machines. | EL50 Binding | 69 |
| `command` | Command schema | The shape of a command message: a request asking a system to do something, unlike an event reporting something that happened. | EL18 Message | 69 |
| `connector` | Connector definition | A ready-made link that moves data between two systems; drawing one does not promise every item arrives. | EL16 Resource | 69 |
| `constraint` | Constraint | A rule the database checks itself, such as no two rows sharing an ID or a price never being negative. | EL21 Rule | 69 |
| `consumer_group` | Consumer group | A group of readers sharing the work of reading a topic or queue, and the rule for dividing messages among them. | EL16 Resource | 69 |
| `container` | Container / process instance | A running packaged program, such as a Docker container or process, placed on a machine by a scheduler. | EL16 Resource | 100 |
| `context` | Bounded context | In domain-driven design, the boundary inside which a business model and its words have one agreed meaning. | EL07 Subject | 69 |
| `cube` | Cube / analytic model | In analytics, measures such as sales arranged so they can be viewed across several dimensions at once, such as time, region and product. | EL07 Subject | 70 |
| `dashboard` | Dashboard | A screen of charts and figures grouped together, with how fresh its data is and who owns it. | EL02 View | 69 |
| `data_product` | Data product | A dataset published for others to use, with an owner, ways to reach it, promises about it, and who uses it. | EL07 Subject | 69 |
| `database` | Database | A database: a named container that holds tables and other data objects, apart from the machine it runs on. | EL54 Namespace | 69 |
| `dataset` | Logical dataset | A collection of records treated as one set of data, without saying where or how it is physically stored. | EL12 Dataset | 70 |
| `dcl` | Deletion / legal-hold instruction | An instruction to delete certain data, or to keep it despite normal deletion, such as for a legal case. | EL21 Rule | 69 |
| `dct` | Data contract | A data contract: a versioned agreement between producer and users on what the data looks like, means and promises. | EL21 Rule | 69 |
| `decision` | Decision record | A record of a design choice: what was chosen, the other options and why. | EL27 Decision | 69 |
| `device` | Edge device / sensor | A small device out in the field, such as a sensor, that collects or stores data locally. | EL16 Resource | 69 |
| `dimension` | Dimension representation | In analytics, the descriptive context, such as product, customer or date, used to group and filter the facts. | EL07 Subject | 70 |
| `document` | Embedded document / object | A structured value nested inside another record, such as an address object inside a customer document. | EL09 ValueSchema | 69 |
| `domain` | Semantic domain | The meaning and allowed values of one kind of data, such as an email address, decided before choosing how any system stores it. | EL08 Domain | 71 |
| `endpoint` | Endpoint / port definition | One named point where data goes in, comes out or is queried, such as a particular API address or port. | EL16 Resource | 69 |
| `entity` | Business entity / concept | A thing the business cares about, such as a customer or an order, described by what it means rather than how it is stored. | EL07 Subject | 75 |
| `entl` | Entitlement / grant | Permission given to someone to use certain data or systems, and how far that permission reaches. | EL52 AccessPolicy | 69 |
| `enumeration` | Enumeration / code set | A fixed list of allowed values, such as the possible statuses of an order, with what each value means. | EL09 ValueSchema | 69 |
| `environment` | Environment | A separate setup for one stage of work, such as development, testing or live production. | EL16 Resource | 69 |
| `export` | Extract / export definition | A definition of data to be extracted or exported for someone to use; each file actually produced is a separate thing. | EL42 Publication | 69 |
| `ext` | Database extension | An add-on installed into a database that brings extra types, functions or features, along with what it depends on. | EL16 Resource | 69 |
| `extension` | Extension / unknown-kind fallback | A custom kind of item not built into DDN, shown with a label so readers know what it is. | EL07 Subject | 69 |
| `fact` | Fact representation | In analytics, a table of recorded events such as sales, holding the numbers to add up at a stated level of detail. | EL07 Subject | 70 |
| `feature` | Feature definition / feature view | In machine learning, a computed input value, such as a customer's average spend, tied to what it describes and to a point in time. | EL12 Dataset | 69 |
| `federation` | Federation / query interface | A single place to ask questions across several data sources at once, without copying their data together. | EL16 Resource | 69 |
| `field` | Field / attribute / property | One named piece of a record, table or object, such as a customer's email, that can be referred to on its own. | EL10 Field | 71 |
| `file` | File / file object | A single file holding data, such as a spreadsheet or an image, rather than a folder or a storage service. | EL32 Asset | 69 |
| `file_set` | File set / table-format dataset | A group of related files treated as one dataset, sometimes with a manifest file that lists them and their versions. | EL12 Dataset | 69 |
| `fixture` | Test fixture / expected output | An approved example input or expected output used by a test to check the results are right. | EL13 Record | 69 |
| `folder` | Folder / prefix | A folder or path prefix that groups items by name; it does not by itself control access or storage. | EL54 Namespace | 69 |
| `foreign_table` | Foreign / external table | A table that appears in the local database while its data actually lives in, and comes from, another system. | EL12 Dataset | 69 |
| `function` | Function | A named piece of code, such as a stored database function, that takes inputs and gives back a result. | EL17 Activity | 69 |
| `gateway` | Decision / routing activity | A point where the flow chooses a path; each outgoing branch is labelled with the condition that picks it. | EL17 Activity | 69 |
| `gpo` | Governance policy | A rule set by the organisation about how data must be handled, linked to what it applies to. | EL21 Rule | 69 |
| `graph` | Property graph / graph dataset | A graph database: things (nodes) joined by links (edges), whose node types and edge types can be drawn separately. | EL12 Dataset | 69 |
| `graph_edge` | Graph edge type | In a graph database, one kind of edge (a link between nodes), which can carry properties and limits on what it connects. | EL55 Association | 69 |
| `graph_node` | Graph node type | In a graph database, one kind of node (a thing), with its labels, properties and how each one is identified. | EL07 Subject | 69 |
| `history` | History representation | Data kept with its past versions, naming which time each version is dated by. | EL12 Dataset | 69 |
| `host` | Host / machine / VM | A computer, physical or virtual, that software runs on. | EL16 Resource | 69 |
| `identity` | Business identity definition | The business rule for telling one thing apart from another, such as by customer number, before any database key is chosen. | EL07 Subject | 69 |
| `index` | Index | A lookup structure the database builds over a table so it can find rows quickly, like the index at the back of a book. | EL16 Resource | 69 |
| `issue` | Open question / issue | An open question or concern that is not settled yet, kept visibly apart from agreed design. | EL26 Assertion | 69 |
| `job` | Job definition | A set-up task that a system can run, described once no matter how many times it actually runs. | EL17 Activity | 69 |
| `key_value` | Key-value collection | A store where each value is found by its key, like a coat-check ticket, with the shape of the values stated. | EL12 Dataset | 69 |
| `keyspace` | Keyspace | In some databases such as Cassandra, the top-level container that groups tables and shares settings like how many copies to keep. | EL54 Namespace | 69 |
| `log` | Durable log / journal | A saved list of records in the order they happened, such as a change log or event journal. | EL12 Dataset | 69 |
| `manifest` | Manifest / data-file metadata | A metadata file listing which data files make up a dataset, a version or a saved snapshot. | EL31 Document | 69 |
| `manual_activity` | Manual data-handling activity | A step people do by hand, such as collecting, approving or correcting data. | EL17 Activity | 69 |
| `map` | Map / dictionary | A lookup structure pairing each key with a value, such as country codes with country names, instead of a fixed list of fields. | EL09 ValueSchema | 69 |
| `materialized_view` | Materialized view | A saved database query whose results are stored as a copy and refreshed from the source tables when needed. | EL12 Dataset | 70 |
| `message` | Message / event schema | The agreed shape of a message or event: its fields, how each one is identified, and which versions stay compatible. | EL18 Message | 69 |
| `metric` | Metric definition | A named business measure, such as monthly revenue, with how it is calculated, at what level of detail and with which filters. | EL24 Measure | 70 |
| `model_artifact` | Model artifact | A saved, versioned machine-learning or computed model, with a record of the data used to train or build it. | EL32 Asset | 69 |
| `namespace` | Generic namespace | A named space for grouping things so names don't clash, used when no more specific kind has been chosen. | EL54 Namespace | 69 |
| `network` | Network / connectivity zone | A network or connected area that machines share; things are only in it when stated, not because the shapes overlap. | EL16 Resource | 69 |
| `note` | Note / explanation | A plain comment attached to part of the diagram to explain it; it changes nothing. | EL30 Text | 153 |
| `object` | Unspecified object | A placeholder box for something you want to name now, leaving for later what kind of thing it really is. | EL07 Subject | 151 |
| `observation` | Observation / evidence | A fact seen in a real running system, with where and when it was seen and how sure we are. | EL25 Observation | 69 |
| `opr` | Operator | A database operator: a symbol such as + or = defined for chosen kinds of values, in databases that allow custom ones. | EL17 Activity | 69 |
| `organization` | Organization / party | A company, department or other party that holds a stated responsibility or contract role. | EL14 Actor | 70 |
| `partition` | Logical partition | One part of a data set split by a rule, such as one month of orders; it is not a machine. | EL12 Dataset | 69 |
| `partition_rule` | Partitioning rule | The rule for splitting a data set into parts, saying which field decides the split and how. | EL21 Rule | 69 |
| `pipeline` | Pipeline / workflow | A chain of data steps run in order; it can be shown as one box or opened up to show each step. | EL17 Activity | 69 |
| `pkg` | Package / module | A database package: a named bundle of related stored functions and procedures, in databases that support packages. | EL54 Namespace | 69 |
| `placement` | Placement binding | A statement that a piece of data or software is put in a particular place, such as a region or machine. | EL50 Binding | 69 |
| `pol` | Database policy object | A security rule kept in the database, such as which rows each user may see in a table. | EL21 Rule | 69 |
| `procedure` | Procedure | A named, stored set of database steps that runs when called and can take inputs. | EL17 Activity | 69 |
| `prv` | Provenance record | A record of where data came from: its sources, the steps that made it and who was responsible. | EL29 Evidence | 69 |
| `pub` | Replication publication | In database replication (copying data between databases), the set of data one database offers to share; offering it does not promise delivery. | EL16 Resource | 69 |
| `qlr` | Quality assertion | A quality check on data with a measurable pass mark, such as 'no more than 1% missing emails'. | EL21 Rule | 69 |
| `qry` | Query definition | A saved, reusable query or statement that asks for or changes data. | EL17 Activity | 69 |
| `query_operation` | Query / read operation | A step that asks a data source a question and gets back a result, without changing anything. | EL17 Activity | 69 |
| `queue` | Queue | A waiting line for messages, stating whether each message goes to just one reader or is copied to every reader. | EL16 Resource | 69 |
| `rdf` | RDF dataset / named graph | Linked data in RDF, a web standard: facts stored as subject–predicate–object statements, with the vocabulary used and which named graph holds them. | EL12 Dataset | 69 |
| `record` | Record / payload shape | The shape of one record or message, meaning which fields it has, reusable by many datasets without being stored data itself. | EL09 ValueSchema | 70 |
| `recovery` | Recovery plan / recovery point | A plan for restoring data after a failure, or the point in time it can be restored to. | EL17 Activity | 69 |
| `region` | Region / geography | A geographic area, such as a country or cloud region, where things are placed. | EL16 Resource | 69 |
| `registry` | Metadata registry | A shared list of agreed definitions, such as code lists, data terms or contracts, that others look up. | EL54 Namespace | 69 |
| `rel` | Relationship concept | A named link between business things, such as a customer placing an order, that can hold facts of its own, like the date. | EL55 Association | 69 |
| `replica` | Replica / deployed copy | One stored copy of some data, linked back to the original it copies. | EL16 Resource | 69 |
| `replica_set` | Replica set / replication group | A group of copies of the same data kept in step, saying which copy leads and how closely they must match. | EL16 Resource | 69 |
| `report` | Report | A defined report: the information it presents, plus the parameters and data it needs. | EL31 Document | 69 |
| `retention` | Retention / expiry definition | A rule for how long data is kept before it expires, including exceptions such as legal holds. | EL21 Rule | 69 |
| `role` | Role / principal | A job or access role, such as 'data steward' or 'reader', used instead of naming a person. | EL15 Role | 70 |
| `router` | Router / placement directory | A service that works out which machine or copy should handle each request for data. | EL16 Resource | 70 |
| `rule` | Business rule | A business rule, such as 'every order needs at least one item', stated without saying which system enforces it. | EL21 Rule | 69 |
| `run` | Run / execution instance | One actual or planned time a job or step was carried out, such as last night's load. | EL36 Run | 69 |
| `sample` | Sample-data grid | A small table of example rows, whether made up, cleaned or real, showing what the data looks like. | EL13 Record | 69 |
| `saved_view` | Diagram / saved view | A saved diagram showing part of the model; the things it shows are not copied, only displayed. | EL02 View | 69 |
| `schedule` | Schedule / timer | A timer that starts work at set times, including which time zone those times are in. | EL51 Schedule | 69 |
| `schema` | SQL schema | A named group inside a database that holds tables and other objects; it is a label space, not a server. | EL54 Namespace | 69 |
| `schema_registry` | Schema registry | A shared list of data layouts (schemas), their versions and the rules for which changes stay compatible. | EL16 Resource | 69 |
| `search_index` | Search index / collection | Data arranged for fast text search, either copied from other data or kept as the main copy, with what it covers stated. | EL12 Dataset | 69 |
| `security_zone` | Security / trust zone | An area with its own security rules about who and what may enter; being in a place does not make it so. | EL16 Resource | 69 |
| `semantic_model` | Semantic model | A business-friendly layer over data that defines the dimensions, metrics and relationships people use in reports. | EL07 Subject | 70 |
| `sequence` | Sequence / identity generator | A database counter that hands out the next number each time, usually to give new rows unique identifiers. | EL16 Resource | 69 |
| `service` | Database / storage service instance | A running database or storage service that others connect to in order to reach the data it holds. | EL16 Resource | 69 |
| `set` | Set / unordered collection | A group of repeated items kept without a fixed order, where the diagram states whether duplicates or ordering are allowed. | EL09 ValueSchema | 69 |
| `shard` | Shard | One slice of data spread across machines, named apart from the copies that store it. | EL12 Dataset | 69 |
| `site` | Local site / data centre | A physical place such as an office or data centre where equipment runs. | EL16 Resource | 69 |
| `slo` | Service-level objective / agreement | A promised service target, such as 'ready by 6 a.m. on 99% of days', with how it is measured. | EL21 Rule | 69 |
| `snapshot` | Data snapshot | A frozen copy of data as it was at one moment or version. | EL45 Snapshot | 69 |
| `sql_domain` | SQL domain | A database type with built-in limits, such as 'a positive whole number', created in the database itself rather than the early design-level domain. | EL09 ValueSchema | 69 |
| `sql_type` | SQL user-defined type | A data type defined by the database designer, such as an address made of street, city and postcode. | EL09 ValueSchema | 69 |
| `sub` | Replication subscription | In database replication (copying data between databases), one database's request to receive shared data, and how incoming changes are applied. | EL16 Resource | 69 |
| `subscription` | Subscription | A reader's standing request to receive certain messages, with any filter and how they are delivered. | EL16 Resource | 69 |
| `synonym` | Synonym / database alias | A second name in a database that points to another object, so it can be used by that shorter or different name. | EL07 Subject | 69 |
| `table` | Table | A database table: a named grid of rows and columns, which you can draw before deciding the column types. | EL12 Dataset | 70 |
| `team` | Team / owner group | A named group of people who own or run something. | EL14 Actor | 70 |
| `tensor` | Tensor / multidimensional array | A grid of numbers in more than two directions, like a stack of tables, whose axes have names. | EL12 Dataset | 69 |
| `term` | Glossary term | A word the business uses, with its agreed definition and any other names it goes by. | EL07 Subject | 71 |
| `test` | Validation / test execution | A check that runs on known inputs and confirms the results meet stated expectations. | EL17 Activity | 69 |
| `time_series` | Time-series dataset | Measurements recorded over time, such as temperature readings, with what each series measures, its timestamps and how long data is kept. | EL12 Dataset | 69 |
| `timeline` | Timeline / version branch | An ordered history, or a branch of one, showing how a model or data changed over time. | EL51 Schedule | 69 |
| `topic` | Topic / retained event channel | In event streaming, a named channel where events are published and kept for a while, with its partitioning and access rules. | EL16 Resource | 69 |
| `trigger` | Trigger | Database code that runs by itself when something happens to the data, such as a row being added or changed. | EL17 Activity | 69 |
| `unit` | Unit / quantity definition | A unit of measure, such as kilograms or dollars, with what it measures and how it converts to related units. | EL09 ValueSchema | 69 |
| `variant` | Union / structural variant | A value that can take one of several shapes, with a rule, often a tag field, saying which shape it has. | EL09 ValueSchema | 69 |
| `vector` | Vector collection / index | A collection of vectors (lists of numbers that capture meaning, often made by an AI model), kept for finding similar items. | EL12 Dataset | 69 |
| `view` | View | A saved database query that looks like a table but shows data drawn from other tables instead of keeping its own copy. | EL12 Dataset | 69 |
| `volume` | Volume / tablespace / filegroup | A unit of storage space, such as a disk volume or a database tablespace, where data is physically kept. | EL16 Resource | 69 |
| `webhook` | Webhook definition | A web address one system calls to tell another that something happened, with rules for retrying and proving who called. | EL16 Resource | 69 |
| `wide_column` | Wide-column family | In a wide-column database, a table-like group of rows where each row can hold many columns and the keys decide grouping and sort order. | EL12 Dataset | 69 |
| `window` | Time window / watermark definition | A span of time used to group arriving data, such as each five minutes, with rules for late arrivals. | EL51 Schedule | 69 |
| `workspace` | Project / workspace | A project or working area where people organise shared work on a platform; who owns it is shown separately. | EL54 Namespace | 69 |
| `write_operation` | Write / mutation operation | A step that adds, changes or removes data, stating whether it happens all at once and who may do it. | EL17 Activity | 69 |
| `zone` | Availability / fault zone | An area within a region that is built to fail separately from others, so a problem in one need not stop the rest. | EL16 Resource | 69 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `ack` | acknowledges | The source receiver tells the target sender or coordinator that its message arrived. | RL31 invokes | 6 |
| `aggregates` | aggregates into | The target is a summary, such as a total or average, built from many detailed source items. | RL30 derives-from | 6 |
| `aliases` | aliases | The source is another name for the target; both names lead to the same single thing. | RL86 aliases | 6 |
| `appear` | appearance of | The source is one more place the target is drawn in a view; it is the same item, not a second copy. | RL03 appears | 6 |
| `assoc` | associated with | Two things are linked by a named business relationship, such as a customer and their orders; the plain line sets no rule and points nowhere. | RL17 associated | 54 |
| `bindfield` | sample field binds to | The source column in a sample data grid holds values for the target field in the data structure. | RL83 binds | 6 |
| `binds` | has representation binding | The source domain is tied to the target binding, which says how it is stored on one platform: type, size and limits. | RL75 bound-to | 6 |
| `calls` | calls definition | In code or definitions, the source calls the target function or routine; it says nothing about data moving at run time. | RL31 invokes | 6 |
| `cancel` | cancels | The source stops the target activity or run before it finishes. | RL31 invokes | 6 |
| `candidate` | candidate domain match | The target domain is only a suggested match for the source field, still waiting for a person to approve it. | RL10 has-domain | 6 |
| `capture` | captures changes into | Changes made in the source, such as new or updated rows, are picked up and fed into the target. | RL25 flows-to | 6 |
| `class` | classified as | The source resource or field carries the target label, such as 'confidential' or 'personal data', that sets how it is handled. | RL17 associated | 6 |
| `coloc` | co-located with | Both ends must be kept in the same place, such as one server or region, under a named rule; direction does not matter. | RL17 associated | 6 |
| `compat` | compatible with | The source version works with the target version under a named compatibility rule, though they are not the same. | RL87 compatible-with | 6 |
| `consent` | permitted under | The source processing or dataset is allowed only because of the target permission or consent record. | RL38 constrained-by | 6 |
| `consumed` | used as input by | The source data is taken in and used by the target activity or run. | RL28 consumes | 6 |
| `contract` | conforms to contract | The source producer, interface or dataset promises to match the target agreement on shape, content and quality. | RL38 constrained-by | 6 |
| `copyof` | replica of | The source is a copy of the target; this records where the copy came from, not the ongoing copying. | RL20 copy-of | 6 |
| `decision` | records decision for | The source decision record notes a choice that affects the target element, with its reasons kept on the record. | RL51 decides | 6 |
| `delete` | propagates deletion to | When something is deleted at the source, the source tells the target downstream system to delete its copy too. | RL25 flows-to | 6 |
| `deliver` | delivers to | The source channel hands messages on to the target subscriber, group or consumer. | RL25 flows-to | 6 |
| `depends` | depends on | The source needs the target to exist or work first; if the target changes or breaks, the source may be affected. | RL23 depends-on | 8 |
| `deployed_on` | deployed on | In UML deployment diagrams, the source software or artifact runs on the target node, device or runtime environment. | RL60 deployed-on | 1 |
| `derives` | derives into | The target is data computed or reshaped from the source data; the arrow runs from the original to the result. | RL30 derives-from | 7 |
| `domain` | uses semantic domain | The source field takes its meaning and allowed values from the target domain, a named kind of value such as 'email address'. | RL10 has-domain | 6 |
| `edge` | graph edge connects | In a graph data model, the line says two kinds of node are linked by a named kind of edge, such as 'follows' between people. | RL34 connects | 6 |
| `emb` | embeds | The source holds the target inside itself as a nested part, like an address stored within a customer record; the diamond marks the container. | RL15 part-of | 6 |
| `enforces` | enforces constraint on | The source mechanism, such as a check, trigger or index, is what makes the target's rule actually hold. | RL88 enforces | 6 |
| `evidence` | supports assertion about | The source record, such as a log or document, backs up a claim made about the target; it is not proof. | RL41 supports | 6 |
| `example` | illustrates | The source sample data shows what the target structure or behaviour looks like in practice. | RL16 references | 6 |
| `export` | exports to | Data leaves the source and is written out to the target as a file or output meant for someone else to use. | RL25 flows-to | 6 |
| `exposes` | exposes interface | The source resource offers the target interface so that others can reach it. | RL84 exposes | 6 |
| `extract` | extracts into | Data is pulled out of the source and into the target, as the first step of moving it elsewhere. | RL25 flows-to | 6 |
| `failover` | activates failover to | When something fails, the source switches work over to the target backup service or activity. | RL31 invokes | 6 |
| `feature` | computes feature into | The target is an input value for machine learning, called a feature, worked out from the source data. | RL30 derives-from | 6 |
| `filters` | filters into | The target is the source's data with only some rows or items kept. | RL30 derives-from | 6 |
| `flow` | transfers data to | A general claim that the source sends data to the target, without saying how it travels or what kind of transfer it is. | RL25 flows-to | 6 |
| `gate` | gates execution of | The target activity may run only once the source condition or approval is met. | RL36 triggered-by | 6 |
| `generates` | generates | The source activity or run creates the target data or item as its output. | RL29 produces | 6 |
| `grant` | grants access to | The source permission gives access to the target protected resource; who receives it is linked separately. | RL79 applies-to | 6 |
| `hold` | preserved under | The source must be preserved unchanged under the target legal hold, even if normal rules would delete it. | RL38 constrained-by | 6 |
| `ident` | identifies | The source, often a key or set of fields, is what tells one target item apart from every other. | RL17 associated | 6 |
| `implements` | implements | The source is the working build of the target contract or design, such as code that fulfils an interface. | RL85 implements | 6 |
| `import` | imports into | Data from an outside file or system at the source is brought into the target, which manages it from then on. | RL25 flows-to | 6 |
| `instance` | instance of | The source is one real, running copy made from the target definition, such as a live database made from a design. | RL12 instance-of | 6 |
| `invalidate` | invalidates cache via | The source sends a notice that stored cache copies are out of date to the target that clears or refreshes them. | RL25 flows-to | 6 |
| `invoke` | invokes execution | The source step starts the target step running; any data sent with the request is drawn as a separate flow. | RL31 invokes | 6 |
| `issue` | questions | The source issue raises an open question or problem about the target element. | RL16 references | 6 |
| `joins` | contributes to join result | The source is one of several inputs matched up and combined into the target join result. | RL30 derives-from | 6 |
| `load` | loads into | Prepared data from the source is written into the target storage. | RL25 flows-to | 6 |
| `lookup` | looks up using | The source checks the target reference list or table to find or translate a value, such as a country name from a code. | RL26 reads | 6 |
| `masks` | masks into | The target is the source's data with sensitive values hidden or scrambled under a named privacy rule. | RL30 derives-from | 6 |
| `mem` | has member | The target is listed as a member of the source group or collection, without the group owning it. | RL02 member | 6 |
| `namespace` | member of namespace | The source's name belongs to the target scope, such as a database folder of tables, where that name is looked up. | RL59 located-in | 6 |
| `navigation` | navigates to | In a wireframe flow, using a button, image area or screen at the source takes the user to the target screen. | RL25 flows-to | 2 |
| `note` | annotates | A note at the source explains or comments on the target element; it changes nothing about the target. | RL52 annotates | 6 |
| `operate` | operated by | The target person or team keeps the source service or pipeline running day to day. | RL55 responsible-to | 6 |
| `owns` | owned by | The source resource is owned by the target person or team, who is answerable for it. | RL55 responsible-to | 6 |
| `part` | partitioned into | The source dataset is split into pieces, and the target is one of those pieces, not a backup copy of the whole. | RL15 part-of | 7 |
| `placed` | placed on | The source copy or resource actually sits on the target machine, region or service. | RL59 located-in | 6 |
| `policy` | governed by | The source resource or flow must follow the rules in the target policy. | RL38 constrained-by | 6 |
| `precede` | must precede | The source activity must finish, or reach its stated point, before the target activity may happen. | RL24 precedes | 6 |
| `publish` | publishes to | The source sends messages or data out onto the target channel or public interface for others to pick up. | RL25 flows-to | 6 |
| `quality` | validated against | The source data is checked against the target quality rule, such as 'no missing dates'. | RL38 constrained-by | 6 |
| `queries` | queries interface of | The source asks the target interface or dataset for data and gets answers back, without changing it. | RL26 reads | 6 |
| `read` | read produces input for | The source is data that a reading step takes in; the arrow follows the data toward the reader, not the request. | RL26 reads | 6 |
| `realizes` | realizes partition | The source, a deployed copy of a data piece, is the real storage for the target, a planned partition. | RL14 realizes | 6 |
| `ref` | references | The source points to the target by name or key, like a field that holds another record's ID, without owning or calling it. | RL16 references | 14 |
| `refines` | refines | A more detailed item elaborates a less detailed one, for example a logical entity refines a conceptual entity. | RL94 refines | 1 |
| `refresh` | refresh depends on | The source, a saved query result, must be recalculated from the target whenever the target changes or its refresh rule runs. | RL23 depends-on | 6 |
| `reject` | routes rejected data to | Records that fail checks are sent from the source to the target holding area for later review, instead of being dropped. | RL25 flows-to | 6 |
| `replay` | replays into | Saved messages or log entries from the source are sent again, in order, to the target to be processed again. | RL25 flows-to | 6 |
| `replicate` | replicates to | The source keeps a copy of its data in the target, and the target copy stays a separate, named copy. | RL25 flows-to | 6 |
| `report` | contributes to report | The source data or measure feeds the target report or dashboard. | RL30 derives-from | 6 |
| `reports_to` | has direct report | In an org chart, the source manager has the target person as a direct report; the top of the tree has no manager above it. | RL57 reports-to | 7 |
| `represents` | represents | The source data structure stands for the target business idea, such as a CUSTOMER table standing for 'customer'. | RL14 realizes | 6 |
| `resides` | must reside within | The source resource is allowed to be stored only inside the target area, such as a country; this is a rule, not where it is now. | RL19 maps-to | 6 |
| `restore` | restores into | A backup or recovery step at the source puts data back into the target, rebuilding an earlier state. | RL25 flows-to | 6 |
| `retain` | retained under | The source must be kept, and later removed, according to the target retention rule's time limits. | RL38 constrained-by | 6 |
| `retry` | retries | The source, an error handler or schedule, runs the target activity again after it fails. | RL31 invokes | 6 |
| `same` | same business identity | Both ends describe the same real-world thing, such as one customer held in two systems, within a stated scope; neither record is merged. | RL18 equivalent-to | 6 |
| `schedule` | schedules | The source timetable decides when the target job or activity runs, such as every night at two o'clock. | RL76 scheduled-by | 6 |
| `slo` | subject to objective | The source service or flow must meet the target service-level objective, a measurable target such as 99.9% uptime. | RL38 constrained-by | 6 |
| `snapshot` | copies snapshot to | A copy of the source frozen at one moment is sent to the target. | RL25 flows-to | 6 |
| `steward` | stewarded by | The target person or team looks after what the source resource means and keeps its definitions correct. | RL55 responsible-to | 6 |
| `subtype` | specializes | In a data model, the source type is a narrower kind of the target, adding rules but never loosening them; the triangle marks the general type. | RL13 specializes | 6 |
| `supersedes` | supersedes | The source replaces the target, an older item that is kept for history but no longer current. | RL22 supersedes | 6 |
| `sync` | synchronizes toward | Changes go one way, from the source toward the target, to keep them matching; draw two arrows for both ways. | RL25 flows-to | 6 |
| `test` | tests expectation for | The source test, or its prepared test data, checks that the target behaves as expected. | RL40 verifies | 6 |
| `traces` | traces | The source traces to a related item, for example at another modelling level, without claiming refinement or implementation. | RL16 references | 1 |
| `train` | trains | The source data or training step is used to teach the target, a machine-learning model, from examples. | RL30 derives-from | 6 |
| `trigger` | triggers | The source event, step or condition starts the target activity when it happens. | RL36 triggered-by | 6 |
| `uses` | uses resource | The source program or step needs the target resource, such as a server, file or service, to do its work. | RL23 depends-on | 6 |
| `version` | version of | The source is one specific version of the target, which is the lasting identity all its versions share. | RL21 version-of | 6 |
| `write` | writes output to | The source step or program puts its results into the target dataset or interface. | RL27 writes | 6 |

## Agent flow

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `agent.agent` | Agent | An AI agent that carries out a step of the workflow. | EL14 Actor | 2 |
| `agent.end` | End | Where the workflow finishes. | EL19 Event | 2 |
| `agent.human` | Human | A person who reviews, approves or supplies input. | EL14 Actor | 2 |
| `agent.memory` | Memory | Shared memory or a store agents read and write. | EL12 Dataset | 2 |
| `agent.model` | Model | A language or other model an agent calls. | EL16 Resource | 2 |
| `agent.start` | Start | Where the workflow begins. | EL19 Event | 2 |
| `agent.tool` | Tool | A tool or function an agent can call. | EL16 Resource | 2 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `agent.call` | Calls | An agent calls a tool, model or memory and gets a result back. | RL31 invokes | 2 |
| `agent.flow` | Next step | In an AI agent workflow, the work moves on from the source step to the target step. | RL25 flows-to | 2 |
| `agent.handoff` | Hands off to | One agent hands the task to another. | RL25 flows-to | 2 |

## Analysis

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `analysis.role` | Responsible role | A named person, team or job that can be responsible for tasks, as in a RACI responsibility chart. | EL15 Role | 58 |
| `analysis.task` | Activity / task | One piece of work or activity, listed so that people, data or timing can be tied to it. | EL17 Activity | 61 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `analysis.access` | Data access | The source task or application uses the target data, as in a CRUD chart of create, read, update and delete. | RL16 references | 7 |
| `analysis.assignment` | Responsibility assignment | The source task is given to the target role or team; in a RACI chart a letter shows the kind of responsibility. | RL58 assigned-to | 7 |
| `analysis.decomposes` | Decomposes into | The source task breaks down into the target, a smaller step that is part of it. | RL94 refines | 7 |
| `analysis.precedes` | Must finish before | The source work must finish before the target work can start. | RL24 precedes | 10 |

## ArchiMate

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `archi.application_component` | Application component | In ArchiMate, a piece of software, such as an application or module, that does part of the work. | EL16 Resource | 58 |
| `archi.application_service` | Application service | In ArchiMate, something useful a piece of software offers to the business or to other software. | EL16 Resource | 58 |
| `archi.business_actor` | Business actor | In ArchiMate (a notation for describing how an organisation works), a person, team or organisation that does things in the business. | EL14 Actor | 58 |
| `archi.business_interface` | Business interface | In ArchiMate, the point of contact where a business service is offered, such as a website, phone line or counter. | EL16 Resource | 58 |
| `archi.business_process` | Business process | In ArchiMate, a series of business steps that together produce a result, such as handling an order. | EL17 Activity | 58 |
| `archi.business_role` | Business role | In ArchiMate, a part someone plays in the business, such as customer or approver, that one or more actors can take on. | EL15 Role | 58 |
| `archi.business_service` | Business service | In ArchiMate, something useful the business offers to customers or to other parts of the organisation. | EL16 Resource | 58 |
| `archi.technology_node` | Technology node | In ArchiMate, a computer, server or other platform that software runs on or is stored on. | EL16 Resource | 58 |
| `archi.technology_service` | Technology service | In ArchiMate, something the technology layer offers to software, such as storage, hosting or networking. | EL16 Resource | 58 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `archi.rel` | serves / relates to | In ArchiMate, the source serves the target or is otherwise related to it; the open arrowhead points at the element being served. | RL17 associated | 7 |

## BPMN

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `bpmn.association` | Data association | In BPMN, data moves between a data object or store and an activity or event: the dotted arrow shows the way. | RL17 associated | 8 |
| `bpmn.conversationlink` | Conversation link | In a BPMN conversation diagram, the source participant takes part in the target conversation, drawn as a double line. | RL25 flows-to | 7 |
| `bpmn.messageflow` | Message flow | In BPMN, a message is sent from the source in one participant to the target in another, drawn as a dashed arrow. | RL25 flows-to | 9 |

## C4

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `c4.component` | Component | In a C4 diagram, a group of related code inside a container that has one clear job. | EL16 Resource | 58 |
| `c4.container` | Container (app/service) | In a C4 diagram, a separately running part of a system, such as a web app, mobile app or service; not a Docker container. | EL16 Resource | 60 |
| `c4.person` | Person | In a C4 diagram, a person or kind of user, such as a customer or an administrator, who uses the software system. | EL14 Actor | 61 |
| `c4.queue` | Queue/topic | In a C4 diagram, a message queue or topic where one part leaves messages for others to pick up, by one reader or by many. | EL16 Resource | 58 |
| `c4.store` | Data store | In a C4 diagram, a database or other place where a system keeps its data. | EL12 Dataset | 59 |
| `c4.system` | System | In a C4 diagram, a whole software system that gives its users something useful, shown as one box at the top level. | EL16 Resource | 60 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `c4.rel` | Uses / interacts with | In a C4 diagram, the source uses or talks to the target; the label says how, for example reading orders over the web. | RL17 associated | 9 |

## Chen ER

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `chen.association` | Relationship | In a Chen diagram, a diamond that shows how entities are connected, such as a customer placing an order. | EL55 Association | 57 |
| `chen.attribute` | Attribute | In a Chen diagram, one fact recorded about an entity, such as a customer's name, drawn as an oval. | EL10 Field | 57 |
| `chen.entity` | Entity | In a Chen diagram, a kind of thing the business keeps track of, such as a customer or an order, drawn as a rectangle. | EL07 Subject | 57 |

## CMMN

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `cmmn.casefile` | Case file item | In a CMMN case diagram, a piece of case information, such as a document or record, that tasks read and change. | EL12 Dataset | 58 |
| `cmmn.caseplan` | Case plan model | In a CMMN case diagram, the outer folder-shaped frame holding everything that may be done for one case. | EL17 Activity | 58 |
| `cmmn.decisiontask` | Decision task | In a CMMN case diagram, a task that runs a decision model, such as a decision table, to work out an answer. | EL17 Activity | 58 |
| `cmmn.humantask` | Human task | In a CMMN case diagram, a piece of work that a person carries out, such as reviewing a document. | EL17 Activity | 58 |
| `cmmn.milestone` | Case milestone | In a CMMN case diagram, a rounded shape marking something the case has achieved, such as 'claim approved'. | EL19 Event | 59 |
| `cmmn.processtask` | Process task | In a CMMN case diagram, a task that starts a separate, fixed business process and may wait for it to finish. | EL17 Activity | 58 |
| `cmmn.sentry` | Case sentry | In a CMMN case diagram, a small diamond on a task or stage that says when it may start or when it must end. | EL21 Rule | 59 |
| `cmmn.stage` | Case stage | In a CMMN case diagram, a group of related tasks and items that open or close together, like a chapter of the case. | EL17 Activity | 59 |
| `cmmn.task` | Task | In a CMMN case diagram, one piece of work in the case, which may be planned or added as needed. | EL17 Activity | 59 |
| `cmmn.timerevent` | Timer event listener | In a CMMN case diagram, a clock symbol that goes off when a set time passes, so something in the case can react. | EL19 Event | 58 |
| `cmmn.userevent` | User event listener | In a CMMN case diagram, a symbol for something a person does, such as pressing a button, that the case listens for. | EL19 Event | 58 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `cmmn.dependency` | Dependency | In a CMMN case diagram, the source needs the target to happen or be done first; the arrow points at what it waits for. | RL23 depends-on | 8 |
| `cmmn.sentryref` | Sentry on-part | In a CMMN case diagram, the source event or case-file change is what the target sentry is waiting for before it lets work start or finish. | RL36 triggered-by | 7 |

## Data-flow diagram

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `dfd.external` | External participant | A person, organisation or system outside the one being described that sends data in or receives data out. | EL14 Actor | 59 |
| `dfd.process` | Data process | In a data flow diagram, a step that takes data in, uses or changes it, and sends data out. | EL17 Activity | 59 |
| `dfd.store` | Data store | In a data flow diagram, a place where data is kept to be used later, such as a file or a table. | EL12 Dataset | 59 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `dfd.data` | Data transfer | Data moves from the source to the target; the label says what data it is. | RL25 flows-to | 8 |

## Decision rules

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `rule.row` | Decision rule | In a decision table, one rule: a row of conditions to check and the result to use when they all match. | EL21 Rule | 58 |

## DMN

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `dmn.bkm` | Business knowledge model | In DMN, a reusable piece of decision logic, such as a rule table, drawn as a box with clipped corners. | EL17 Activity | 58 |
| `dmn.decision` | Decision | In DMN (Decision Model and Notation), a rectangle naming one decision that works out an answer from its inputs. | EL17 Activity | 58 |
| `dmn.decisionservice` | Decision service | In DMN, a rounded box grouping decisions that can be called together as one service from outside. | EL17 Activity | 58 |
| `dmn.inputdata` | Input data | In DMN, information that comes from outside and feeds decisions, drawn as a rounded box. | EL13 Record | 58 |
| `dmn.knowledgesource` | Knowledge source | In DMN, a person, policy or document that gives a decision its authority, drawn with a wavy bottom. | EL07 Subject | 58 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `dmn.authorityreq` | Authority requirement | In DMN, the source knowledge source is the authority behind the target, such as a policy, regulation or expert that governs a decision. | RL23 depends-on | 7 |
| `dmn.inforeq` | Information requirement | In DMN, the source's result or data is needed by the target decision; the solid arrowhead points at the decision. | RL23 depends-on | 7 |
| `dmn.knowledgereq` | Knowledge requirement | In DMN, the target uses the logic of the source business knowledge model; the dashed open arrow points at the one using it. | RL23 depends-on | 7 |

## EPC

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `epk.connector` | Connector | In an EPC, a small circle marked AND, OR or XOR where the process splits or joins. | EL17 Activity | 59 |
| `epk.event` | Event | In an EPC (event-driven process chain), a six-sided shape naming a situation that has happened, which starts or follows a function. | EL19 Event | 59 |
| `epk.function` | Function | In an EPC (event-driven process chain), a rounded box naming a task that is done, always between events. | EL17 Activity | 59 |
| `epk.infoobject` | Information object | In an EPC, a document or piece of information that a function reads or produces. | EL18 Message | 58 |
| `epk.orgunit` | Organizational unit | In an EPC, a department or team that carries out a function, drawn as an oval. | EL14 Actor | 58 |
| `epk.processlink` | Process link | In an EPC, a signpost to another process chain, showing where this process continues or comes from. | EL17 Activity | 58 |
| `epk.role` | Role | In an EPC, a job or position, rather than a whole team, responsible for carrying out a function. | EL15 Role | 58 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `epk.assigned` | Assigned to | In an EPC, the source org unit or role is responsible for carrying out the target function. | RL58 assigned-to | 7 |
| `epk.infoflow` | Informs | In an EPC, information moves between a function and an information object: read from it or written into it. | RL25 flows-to | 7 |
| `epk.links` | Links process | In an EPC, the source process link hands control to, or receives it from, the target event or function in another chain. | RL16 references | 7 |
| `epk.next` | Control passes to | In an EPC, the process moves from the source to the target, alternating between events and functions through connectors. | RL25 flows-to | 8 |

## Event model

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `em.automation` | Automation | A process that reacts to a read model and issues commands. | EL16 Resource | 2 |
| `em.command` | Command | An intention to change the system. | EL17 Activity | 2 |
| `em.event` | Event | A fact the system recorded. | EL19 Event | 2 |
| `em.screen` | Screen | A screen or other interface a person uses (a wireframe). | EL16 Resource | 2 |
| `em.view` | Read model | Information built from events and shown or used later. | EL12 Dataset | 2 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `em.flow` | Leads to | In Event Modeling, the source leads to the target next on the timeline, such as a command recording an event. | RL25 flows-to | 2 |

## Family tree

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `family.person` | Family person | In a family tree, one person, often shown with birth and death years. | EL14 Actor | 58 |
| `family.union` | Partnership union | In a family tree, a small join point for a couple's partnership, from which lines run down to their children. | EL55 Association | 58 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `family.parent_of` | parent of | In a family tree, the source is a parent, or a couple's join point, and the target is their child; the arrow points at the child. | RL89 parent-of | 7 |
| `family.partner_of` | partner of | In a family tree, the two people are partners, such as a married couple, or the person belongs to that partnership's join point. | RL90 partner-of | 7 |

## Fault tree

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `tree.event` | Basic event | In a fault tree, a basic failure that is not broken down further, drawn as a circle at the bottom of a branch. | EL19 Event | 59 |
| `tree.gate` | Logic gate | In a fault tree, an AND or OR symbol saying whether all, or any one, of the inputs below cause the event above. | EL21 Rule | 59 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `tree.input` | has input | In a fault tree, the target event or gate is one of the inputs that the source gate combines. | RL68 uses-input | 8 |

## Fishbone (cause and effect)

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `quality.category` | Cause category | In a fishbone diagram, a main group of causes, such as people, methods or machines, drawn as a large bone. | EL06 Collection | 58 |
| `quality.cause` | Possible contributing cause | In a fishbone diagram, one suspected reason behind the problem, drawn as a smaller bone on a category. | EL26 Assertion | 58 |
| `quality.effect` | Effect under investigation | In a fishbone diagram, the problem or result being investigated, written at the fish's head. | EL26 Assertion | 58 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `quality.cause` | Contributes to | In a fishbone diagram, the source cause or category may help bring about the target, its parent bone or the problem. | RL48 influences | 7 |

## Flowchart

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `flow.acceptsignal` | Accept signal | In an activity diagram, a step that waits until a particular signal, a message from elsewhere, arrives before the flow carries on. | EL17 Activity | 68 |
| `flow.annotation` | Annotation | A note that explains a symbol beside it; it adds commentary only and does not change the flow. | EL30 Text | 68 |
| `flow.callconversation` | Call conversation | In a BPMN conversation diagram, a thick-edged hexagon that reuses a conversation defined somewhere else. | EL17 Activity | 69 |
| `flow.card` | Card | In an ISO 5807 flowchart, data held on a punched card, drawn as a box with its top corner cut off. | EL13 Record | 68 |
| `flow.choreotask` | Choreography task | In a BPMN choreography, one exchange of messages between two or more participants, drawn as a box with a band naming each participant. | EL17 Activity | 68 |
| `flow.collate` | Collate | In an ISO 5807 flowchart, an hourglass-shaped step that combines sets of items and splits them again in a new arrangement. | EL17 Activity | 68 |
| `flow.connector` | Connector | In a flowchart, a small labelled circle that jumps the flow to a matching circle on the same page, so long lines need not cross. | EL11 Port | 68 |
| `flow.conversation` | Conversation | In a BPMN conversation diagram, a hexagon for a set of related messages passed between the participants linked to it. | EL17 Activity | 69 |
| `flow.datainput` | Data input | In BPMN, information the whole process needs from outside to do its work, drawn as a page with a hollow arrow. | EL12 Dataset | 68 |
| `flow.dataobject` | Data object | In BPMN, a page-shaped symbol for information that a process step creates or uses while the process runs. | EL12 Dataset | 68 |
| `flow.dataoutput` | Data output | In BPMN, information the whole process hands back as its result, drawn as a page with a filled arrow. | EL12 Dataset | 68 |
| `flow.datastore` | Data store | In BPMN, a place such as a database where a process keeps information that lasts after the process ends. | EL12 Dataset | 68 |
| `flow.decision` | Decision | A diamond where the flow asks a question and follows one of several labelled paths depending on the answer. | EL17 Activity | 69 |
| `flow.delay` | Delay | In an ISO 5807 flowchart, a D-shaped symbol for a wait, where nothing happens until a time passes or something arrives. | EL17 Activity | 68 |
| `flow.display` | Display | In an ISO 5807 flowchart, a step that shows information on a screen or other display for a person to read. | EL17 Activity | 68 |
| `flow.document` | Document | In a flowchart, a printed or paper document the process produces or reads, drawn as a box with a wavy bottom. | EL31 Document | 68 |
| `flow.end` | End | Where the process finishes; every path through the flowchart ends at one of these. | EL19 Event | 68 |
| `flow.flowfinal` | Flow final | In an activity diagram, a circle with a cross that ends just one path while other paths running alongside keep going. | EL19 Event | 68 |
| `flow.forkjoin` | Fork / join | In an activity diagram, a thick bar that splits one flow into paths running at the same time, or waits for them and joins them. | EL17 Activity | 68 |
| `flow.gateway` | Gateway | In BPMN (a business process notation), a diamond where the flow splits into paths or joins them, following the rule its marker shows. | EL17 Activity | 68 |
| `flow.group` | Group | In BPMN, a dashed rounded box drawn around related symbols to show they belong together; it does not change the flow. | EL04 Region | 68 |
| `flow.intermediate` | Intermediate event | In BPMN, a double circle for something that happens partway through a process, such as a message arriving or a timer running out. | EL19 Event | 68 |
| `flow.io` | Input / output | In a flowchart, a slanted box where data comes into the process or results go out of it. | EL17 Activity | 68 |
| `flow.isoextract` | Extract | In an ISO 5807 flowchart, an upward triangle where some items are taken out of a larger set. | EL17 Activity | 68 |
| `flow.isomerge` | Merge | In an ISO 5807 flowchart, a downward triangle where two or more sets of items are combined into one set. | EL17 Activity | 68 |
| `flow.loopend` | Loop end | In an ISO 5807 flowchart, the bottom of a loop, matched by name to its loop start, where the repeated steps close. | EL17 Activity | 68 |
| `flow.loopstart` | Loop start | In an ISO 5807 flowchart, the top of a loop, a box with clipped corners naming the loop and when it stops. | EL17 Activity | 68 |
| `flow.manualinput` | Manual input | In an ISO 5807 flowchart, a step where a person keys in data by hand, drawn as a box with a sloping top. | EL17 Activity | 68 |
| `flow.manualop` | Manual operation | In an ISO 5807 flowchart, a step a person does by hand rather than a machine, drawn as an upside-down trapezoid. | EL17 Activity | 68 |
| `flow.merge` | Merge | In a UML activity diagram, a diamond where alternative paths come back together into one, without waiting for one another. | EL17 Activity | 68 |
| `flow.objectnode` | Object node | In an activity diagram, a box for a thing, such as an order or a report, that is passed from one action to the next. | EL07 Subject | 68 |
| `flow.offpage` | Offpage | In a flowchart, a marker showing the flow carries on at a matching marker on another page. | EL11 Port | 68 |
| `flow.parallelmode` | Parallel mode | In an ISO 5807 flowchart, a pair of parallel lines where several paths start or finish at the same time. | EL17 Activity | 68 |
| `flow.preparation` | Preparation | In an ISO 5807 flowchart, a hexagon for setting things up before the main work, such as setting a counter or a switch. | EL17 Activity | 68 |
| `flow.process` | Process | A step where something gets done, drawn as a plain box in a flowchart. | EL17 Activity | 69 |
| `flow.sendsignal` | Send signal | In an activity diagram, a step that sends a signal, a message to something elsewhere, then carries on without waiting; drawn arrow-shaped. | EL17 Activity | 68 |
| `flow.sort` | Sort | In an ISO 5807 flowchart, a diamond split by a line across its middle, for putting a set of items into order. | EL17 Activity | 68 |
| `flow.start` | Start | Where the process begins; every path through the flowchart starts here. | EL19 Event | 68 |
| `flow.storage` | Storage | In a flowchart, a place where data is kept, such as a file or disk, that the process reads from or writes to. | EL12 Dataset | 68 |
| `flow.subconversation` | Sub-conversation | In a BPMN conversation diagram, a hexagon with a plus sign that bundles several conversations, which are shown in detail elsewhere. | EL17 Activity | 69 |
| `flow.subprocess` | Predefined process | A step that runs another process already described elsewhere, drawn as a box with double lines at its sides. | EL17 Activity | 69 |
| `flow.timeevent` | Time event | In an activity diagram, an hourglass marking a wait until a set time or until a period has passed. | EL19 Event | 68 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `flow.annotation` | Annotates | Attaches the source note to the target symbol it explains; drawn as a plain line with no arrowheads. | RL52 annotates | 7 |
| `flow.continues` | Continues at | The flow leaving at the source off-page marker picks up again at the matching target marker on another page. | RL16 references | 7 |
| `flow.next` | Control passes to | Control passes from the source step to the target step once the source is done; the filled arrowhead points at the next step. | RL25 flows-to | 19 |

## Function block diagram

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `fbd.block` | Function block | In a function block diagram (a way to program machine controllers), a box that takes values in on its pins and works out new values. | EL17 Activity | 59 |
| `fbd.variable` | Variable | In a function block diagram, a named value, such as a sensor reading or a setting, that feeds a block or holds its result. | EL16 Resource | 59 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `fbd.wire` | Wire | In a function block diagram, carries a value from the source's output to the target's input; the arrowhead points at the input. | RL34 connects | 8 |

## IDEF0

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `idef0.activity` | Activity box | In an IDEF0 model, a box for one function that turns inputs (left) into outputs (right), guided by controls (top) and done by mechanisms (bottom). | EL17 Activity | 58 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `idef0.call` | Call | In an IDEF0 model, the source box's work is carried out by the target function, which is described in detail elsewhere. | RL31 invokes | 7 |
| `idef0.flow` | Flow | In an IDEF0 model, a labelled arrow carrying something from one box's output to another box's input, control or mechanism side. | RL25 flows-to | 7 |

## Ladder logic

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `ladder.coil` | Coil | In a ladder diagram, an output at the right end of a rung that turns on, latches or resets when power reaches it. | EL17 Activity | 58 |
| `ladder.contact` | Contact | In a ladder diagram, a switch-like condition on a rung that lets power through when its input is on, or, for a normally closed contact, off. | EL17 Activity | 58 |
| `ladder.jump` | Jump | In a ladder diagram, an instruction that sends the program to a labelled rung when power reaches it, skipping the rungs between. | EL17 Activity | 58 |
| `ladder.label` | Label | In a ladder diagram, a named marker on a rung that a jump can send the program to. | EL17 Activity | 58 |
| `ladder.return` | Return | In a ladder diagram, an instruction that ends the current program part early when power reaches it. | EL17 Activity | 58 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `ladder.series` | Series connection | In a ladder diagram, power passes along the rung from the source to the target, so both must let it through, like an AND. | RL25 flows-to | 7 |

## Message sequence chart

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `msc.hmscref` | HMSC reference | In a message sequence chart, a box that stands for another whole chart, so a high-level chart (HMSC) can link smaller charts together. | EL17 Activity | 58 |

## Network

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `network.bus` | Network bus | In a network diagram, a shared cable or backbone line that several devices attach to. | EL16 Resource | 59 |
| `network.rack` | Equipment rack | In a rack diagram, a standard equipment frame with numbered slots, called units, that devices are mounted into. | EL16 Resource | 58 |
| `network.server` | Network server | In a network diagram, a computer that provides services to other machines on the network. | EL16 Resource | 59 |
| `network.switch` | Network switch | In a network diagram, a box that connects devices and passes traffic between them. | EL16 Resource | 59 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `network.attaches` | attaches to | In a network diagram, the source device is physically or logically plugged into the target, such as a bus or switch. | RL34 connects | 8 |

## Notes

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `note.sticky` | Sticky note | A coloured sticky note with free text, used on whiteboards and in workshops, which can be pinned in place. | EL30 Text | 69 |

## ORM

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `orm.entitytype` | Entity type | In ORM, a kind of thing we keep facts about, such as Person or Country, drawn as a solid oval. | EL07 Subject | 58 |
| `orm.facttype` | Fact type | In ORM, a kind of fact that links things, such as 'Person was born in Country', drawn as a row of role boxes. | EL55 Association | 58 |
| `orm.valuetype` | Value type | In ORM, a kind of plain value, such as a name or a number, used to name or describe things, drawn as a dashed oval. | EL07 Subject | 58 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `orm.equality` | «equality» | In ORM, the two fact types must always cover exactly the same things: if one holds for something, so must the other. | RL18 equivalent-to | 7 |
| `orm.exclusion` | «exclusion» | In ORM, nothing may appear in both fact types at once; the circled X marks the rule. | RL93 excludes | 7 |
| `orm.plays` | Plays | In ORM, the target entity or value type fills one of the source fact type's roles. | RL17 associated | 7 |
| `orm.subset` | «subset» | In ORM, everything found in the source must also be found in the target; the arrow points at the larger set. | RL92 subset-of | 7 |

## Petri net

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `petri.place` | Place | In a Petri net, a circle that holds tokens (dots) showing what is available or what condition is true right now. | EL20 State | 58 |
| `petri.transition` | Transition | In a Petri net, a bar for an event; when it fires, it takes tokens from its input places and puts tokens in its output places. | EL17 Activity | 58 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `petri.arc` | Arc | In a Petri net, links a place to a transition or back; when the transition fires, tokens move along it, as many as its weight says. | RL25 flows-to | 7 |
| `petri.inhibitor` | Inhibits | In a Petri net, the target transition may fire only while the source place is empty; the small circle sits at the transition end. | RL91 inhibits | 7 |
| `petri.testarc` | Reads | In a Petri net, the transition checks that the place holds tokens but leaves them there when it fires; drawn dashed. | RL25 flows-to | 7 |

## Railroad diagram

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `rr.rule` | Grammar rule | In a railroad diagram, one named grammar rule, drawn as a track you follow to see which words and symbols may come in which order. | EL17 Activity | 2 |

## Requirements

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `req.implementation` | Implementation element | A part of the design or build, such as a component or piece of code, that meets one or more requirements. | EL07 Subject | 59 |
| `req.requirement` | Requirement | A statement of something the system must do or be, with its own ID and wording. | EL22 Requirement | 65 |
| `req.test` | Verification case | A test, inspection or other check that shows whether a requirement is met. | EL17 Activity | 65 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `req.derives` | Derived from | The source requirement was worked out from the target, a broader requirement, and adds detail to it; the arrowhead points at the broader one. | RL30 derives-from | 7 |
| `req.satisfies` | Satisfies | The source part of the design or build meets the target requirement; the open arrowhead points at the requirement. | RL39 satisfies | 7 |
| `req.verifies` | Verifies | The source test or check shows whether the target requirement is met; the open arrowhead points at the requirement. | RL40 verifies | 7 |

## SDL

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `sdl.agent` | Agent | In SDL, an active part of the system, such as a process, that reacts to the signals it receives and sends its own. | EL16 Resource | 58 |
| `sdl.block` | Block | In SDL (a language for describing communicating systems), a box that groups agents and the channels between them, and may hold smaller blocks. | EL16 Resource | 58 |
| `sdl.create` | Create | In an SDL process diagram, the step where the process starts a new copy of another process. | EL17 Activity | 58 |
| `sdl.input` | Input | In an SDL process diagram, the point where the process takes in a signal it has been waiting for and then moves on. | EL17 Activity | 58 |
| `sdl.output` | Output | In an SDL process diagram, the step where the process sends a signal to another part of the system. | EL17 Activity | 58 |
| `sdl.procedure` | Procedure | In an SDL process diagram, a call to a named procedure, a reusable piece of behaviour drawn in its own diagram. | EL17 Activity | 58 |
| `sdl.reset` | Timer reset | In an SDL process diagram, the step that cancels a running timer so it does not go off. | EL17 Activity | 58 |
| `sdl.save` | Save | In an SDL process diagram, a mark that keeps a signal waiting to be handled in a later state instead of now. | EL17 Activity | 58 |
| `sdl.set` | Timer set | In an SDL process diagram, the step that starts a timer and says when it should go off. | EL17 Activity | 58 |
| `sdl.signal` | Signal | In SDL, a named message one part of the system sends to another, which may carry values with it. | EL18 Message | 58 |
| `sdl.signalset` | Signal set | In SDL, a named list of signals grouped so that a channel or gate can name them all at once. | EL18 Message | 58 |
| `sdl.task` | Task | In an SDL process diagram, a plain box for work the process does by itself, such as updating a value. | EL17 Activity | 58 |
| `sdl.timer` | Timer | In SDL, a declared timer: an alarm the process can start, which sends the process a signal when it runs out. | EL19 Event | 58 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `sdl.channel` | Channel | In SDL, a path that carries the listed signals from the source block or agent to the target; the open arrowhead shows which way. | RL25 flows-to | 7 |
| `sdl.links` | Links | In SDL, ties the source signal or signal set to the target block or agent that uses it; drawn as a plain line without arrowheads. | RL16 references | 7 |

## SoaML

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `soaml.agent` | Agent | In SoaML, a participant that acts on its own, sensing and reacting to its surroundings without being told. | EL16 Resource | 58 |
| `soaml.capability` | Capability | In SoaML, an ability something has, such as handling payments, that services can offer, independent of who provides it. | EL16 Resource | 58 |
| `soaml.message` | Message type | In SoaML, a kind of document or data packet that service participants exchange, such as an order or invoice. | EL18 Message | 58 |
| `soaml.milestone` | Milestone | In SoaML, a point along a service's progress worth recording, such as order received or goods delivered. | EL19 Event | 58 |
| `soaml.participant` | Participant | In SoaML, a person, organisation or system that provides or uses services. | EL16 Resource | 58 |
| `soaml.servicecontract` | Service contract | In SoaML, an agreement naming the roles in a service and the rules they follow when they work together. | EL16 Resource | 58 |
| `soaml.serviceinterface` | Service interface | In SoaML, the description of one service: what the provider offers, what the user must offer back, and how they talk. | EL16 Resource | 58 |

## State machine

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `state.choice` | Choice pseudostate | In a UML state machine, a diamond where the next path is picked by checking conditions at the moment it is reached. | EL20 State | 60 |
| `state.entrypoint` | Entry point pseudostate | In a UML state machine, a small circle on a composite state's edge marking a named way in. | EL20 State | 59 |
| `state.exitpoint` | Exit point pseudostate | In a UML state machine, a small circle with a cross on a composite state's edge marking a named way out. | EL20 State | 59 |
| `state.final` | Terminal state | In a state machine, a circled dot marking that the thing's life, or this region's work, has finished. | EL20 State | 62 |
| `state.forkjoin` | Fork/join synchronization bar | In a state machine, a thick bar that splits one path into parallel ones or waits for parallel paths to merge. | EL20 State | 59 |
| `state.history_deep` | Deep history pseudostate | In a UML state machine, an H* in a circle that returns to the exact last nested state used, at every level, when re-entering. | EL20 State | 59 |
| `state.history_shallow` | Shallow history pseudostate | In a UML state machine, an H in a circle that returns to the last sub-state used, one level deep, when re-entering. | EL20 State | 59 |
| `state.initial` | Initial state marker | The filled dot that marks where a state machine starts before anything happens. | EL20 State | 62 |
| `state.junction` | Junction pseudostate | In a UML state machine, a small filled dot where transitions join or split, with the path chosen before moving. | EL20 State | 60 |
| `state.state` | Lifecycle state | In a state machine, one situation something can be in, such as Open or Closed, waiting for an event to change it. | EL20 State | 62 |
| `state.terminate` | Terminate pseudostate | In a UML state machine, a cross that ends the whole machine at once, wherever it was. | EL20 State | 59 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `state.transition` | Event transition | In a state machine, the source state changes to the target when the labelled event happens and any guard condition holds. | RL35 transitions | 11 |

## SysML

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `sysml.block` | Block | In SysML, a building block of a system, physical or logical, with its parts, values and connection points. | EL07 Subject | 65 |
| `sysml.constraint` | Constraint block | In SysML, a reusable rule written as an equation, such as force equals mass times acceleration, linking values. | EL21 Rule | 65 |
| `sysml.flowspec` | Flow specification | In older SysML, a list of the items that may flow in or out through a flow port, with their directions. | EL09 ValueSchema | 62 |
| `sysml.interfaceblock` | Interface block | In SysML, a block that describes what may pass through a connection point, without describing any inner parts. | EL07 Subject | 62 |
| `sysml.testcase` | Test case | In SysML, a test that checks whether a requirement is met. | EL17 Activity | 65 |
| `sysml.valuetype` | Value type | In SysML, a kind of value with units, such as kilograms or metres per second, used to describe a block's properties. | EL07 Subject | 62 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `sysml.allocate` | «allocate» | In SysML, the source, such as a function or software, is assigned to be carried out by the target, such as hardware. | RL58 assigned-to | 13 |
| `sysml.composition` | Composition | In SysML, the target is a part of the source and cannot exist without it; the diamond sits on the whole. | RL15 part-of | 10 |
| `sysml.copy` | «copy» | In SysML, the source requirement is a read-only copy of the target requirement, often reused in another place. | RL20 copy-of | 10 |
| `sysml.derive` | «deriveReqt» | In SysML, the source requirement is worked out from the target requirement, usually as a more detailed consequence. | RL30 derives-from | 10 |
| `sysml.flow` | Item flow | In SysML, a named item, such as fuel, data or a signal, moves from the source to the target. | RL25 flows-to | 13 |
| `sysml.master` | «master» | The source is a version or variant of the target, which is the master it was taken from. | RL21 version-of | 10 |
| `sysml.refine` | «refine» | In SysML, the source explains the target requirement in more detail, for example with a use case or model. | RL94 refines | 10 |
| `sysml.satisfy` | «satisfy» | In SysML, the source design element is claimed to meet the target requirement. | RL39 satisfies | 10 |
| `sysml.trace` | «trace» | In SysML, a loose link saying the source is connected to the target, without claiming any stronger relation. | RL16 references | 17 |
| `sysml.verify` | «verify» | In SysML, the source test case checks whether the target requirement is met. | RL40 verifies | 10 |

## UAF

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `uaf.actualorganization` | Actual organization | In UAF, one real, named organisation, such as a specific company or unit, rather than a type of organisation. | EL14 Actor | 69 |
| `uaf.actualperson` | Actual person | In UAF, one real, named person, rather than a type of person or a post. | EL14 Actor | 69 |
| `uaf.actualresource` | Actual resource | In UAF, one real, specific resource, such as a particular aircraft with its own serial number, rather than a type. | EL16 Resource | 69 |
| `uaf.archdesc` | Architecture description | In UAF, the top-level description of an architecture: its purpose, scope and the views it is made of. | EL16 Resource | 69 |
| `uaf.asset` | Asset | In UAF's security view, something of value, such as data, equipment or a facility, that needs protecting. | EL16 Resource | 69 |
| `uaf.capability` | Capability | In UAF, an ability the enterprise needs to achieve some effect, described without saying who or what will provide it. | EL07 Subject | 69 |
| `uaf.dictionaryentry` | Dictionary entry | In UAF, one term in the architecture's dictionary, with its meaning, so everyone uses words the same way. | EL07 Subject | 69 |
| `uaf.enterprisegoal` | Enterprise goal | In UAF, a specific aim the enterprise intends to reach, usually in support of its vision. | EL23 Goal | 69 |
| `uaf.enterprisevision` | Enterprise vision | In UAF, the long-term picture of what the enterprise wants to become, which its goals and capabilities work toward. | EL23 Goal | 69 |
| `uaf.implementer` | Implementer | In UAF, something that carries out a system or function in practice, such as a piece of software, equipment or a team. | EL16 Resource | 69 |
| `uaf.modelref` | Model reference | In UAF, a pointer to another model or document that this architecture uses or relies on. | EL16 Resource | 69 |
| `uaf.opactivity` | Operational activity | In UAF, a piece of work done in the operation, such as 'plan route', described without saying which system does it. | EL17 Activity | 69 |
| `uaf.opexchange` | Operational exchange | In UAF, something passed between operational performers, such as information, material, people or energy. | EL18 Message | 69 |
| `uaf.opnode` | Operational node | In UAF, a logical place in the operation where activities happen and information is exchanged, whoever or whatever ends up filling it. | EL16 Resource | 69 |
| `uaf.opperformer` | Operational performer | In UAF, anyone or anything that carries out operational activities, described by what it does rather than by a real person or system. | EL16 Resource | 69 |
| `uaf.organization` | Organization | In UAF, a kind of organisation, such as a department or unit, described by its role rather than as a real named body. | EL14 Actor | 69 |
| `uaf.person` | Person | In UAF, a kind of person by type or skills, such as 'pilot', rather than a named individual. | EL14 Actor | 69 |
| `uaf.post` | Post | In UAF, a job position in an organisation, such as 'duty officer', defined apart from whoever fills it. | EL15 Role | 69 |
| `uaf.project` | Project | In UAF, a planned piece of work with a start, an end and a budget that delivers changes to the enterprise. | EL17 Activity | 69 |
| `uaf.projectmilestone` | Project milestone | In UAF, a point in a project's timeline that marks an achievement, such as a system going live. | EL19 Event | 69 |
| `uaf.protocol` | Protocol | In UAF, a standard set of rules for how two parties communicate, such as a network protocol. | EL21 Rule | 69 |
| `uaf.resource` | Resource | In UAF, a thing that is used, consumed or produced, such as equipment, software, data or materials. | EL16 Resource | 69 |
| `uaf.resourcefunction` | Resource function | In UAF, an activity carried out by a resource, such as a piece of software or equipment. | EL17 Activity | 69 |
| `uaf.resourceperformer` | Resource performer | In UAF, anything that can carry out resource functions, such as a system, software, equipment, person or organisation. | EL16 Resource | 69 |
| `uaf.responsibility` | Responsibility | In UAF, a duty or area of accountability that a post, person or organisation is given. | EL15 Role | 69 |
| `uaf.securitycontrol` | Security control | In UAF, a safeguard, such as a password rule or locked door, that protects assets from threats. | EL21 Rule | 69 |
| `uaf.securityelement` | Security element | In UAF's security view, a part of the architecture looked at for security, such as a protected area or system. | EL16 Resource | 69 |
| `uaf.servicefunction` | Service function | In UAF, one thing a service does, described apart from how it is built. | EL17 Activity | 69 |
| `uaf.servicepolicy` | Service policy | In UAF, a rule or limit on how a service is offered or used, such as who may call it. | EL21 Rule | 69 |
| `uaf.servicespec` | Service specification | In UAF, a description of a service: what it offers and how to use it, without saying who provides it. | EL16 Resource | 69 |
| `uaf.standard` | Standard | In UAF, a published set of rules, technical or otherwise, that parts of the architecture must follow. | EL21 Rule | 69 |
| `uaf.standardcollection` | Standard collection | In UAF, a named group of standards adopted together, such as a set that a product line must meet. | EL21 Rule | 69 |
| `uaf.strategicphase` | Strategic phase | In UAF, a stretch of time in the enterprise's plan, used to show which capabilities and goals apply when. | EL23 Goal | 69 |
| `uaf.system` | System | In UAF, a set of parts, such as hardware, software and people, working together as one whole. | EL16 Resource | 69 |
| `uaf.systemfunction` | System function | In UAF, an activity a system carries out, such as 'track position'. | EL17 Activity | 69 |
| `uaf.technology` | Technology | In UAF, a kind of technology or product, such as a radio type or database product, that resources are built from. | EL16 Resource | 69 |
| `uaf.threat` | Threat | In UAF, something that could cause harm to an asset, such as an attacker, a failure or a natural event. | EL26 Assertion | 69 |
| `uaf.viewpoint` | Viewpoint | In UAF, a set way of looking at the architecture, saying which questions a view answers and which diagrams it uses. | EL16 Resource | 69 |
| `uaf.workpackage` | Work package | In UAF, a chunk of project work handed to one team or supplier to deliver. | EL17 Activity | 69 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `uaf.assignedto` | «assignedTo» | In UAF, the source person, post or organisation is assigned to the target, such as a responsibility, role or task. | RL58 assigned-to | 18 |
| `uaf.capabilitydependency` | «capabilityDependency» | In UAF, the source capability needs the target capability to be in place; the arrow points at the one depended on. | RL23 depends-on | 18 |
| `uaf.complieswith` | «compliesWith» | In UAF, the source follows the target standard, standards collection or service policy. | RL37 governed-by | 18 |
| `uaf.exhibits` | «exhibits» | In UAF, the source performer, system or resource actually has the target capability and can deliver it. | RL19 maps-to | 18 |
| `uaf.forecast` | «forecast» | In UAF, the source standard or technology is expected to change into, or be replaced by, the target at a future date. | RL48 influences | 18 |
| `uaf.mapsto` | «mapsTo» | In UAF, the source is linked to the target through a stated mapping, such as an activity to the capability it helps achieve. | RL19 maps-to | 18 |
| `uaf.milestonedependency` | «milestoneDependency» | In UAF, the source milestone can't be reached until the target milestone or project is done. | RL23 depends-on | 18 |
| `uaf.mitigates` | «mitigates» | In UAF, the source security control lowers the chance or harm of the target threat. | RL49 mitigates | 18 |
| `uaf.owns` | «owns» | In UAF, the source person, post or organisation owns the target and is answerable for it. | RL55 responsible-to | 18 |
| `uaf.performs` | «performs» | In UAF, the source performer, person, organisation or system carries out the target activity or function. | RL58 assigned-to | 18 |
| `uaf.satisfiescapability` | «satisfiesCapability» | In UAF, the source meets, at least in part, what the target capability calls for. | RL14 realizes | 18 |
| `uaf.supports` | «supports» | In UAF, the source helps achieve the target, such as an activity supporting a goal or a capability. | RL47 contributes-to | 18 |

## UML

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `uml.actor` | Actor | In a use-case diagram, a person or outside system that uses the system being described, drawn as a stick figure. | EL14 Actor | 75 |
| `uml.artifact` | Artifact | In a UML deployment diagram, a real file that gets deployed, such as a program, library or script. | EL16 Resource | 72 |
| `uml.class` | Class | A blueprint for one kind of thing: its name, the facts it holds and what it can do. | EL07 Subject | 74 |
| `uml.collaboration` | Collaboration | In UML, a dashed oval naming a group of roles that work together to achieve one task. | EL16 Resource | 71 |
| `uml.component` | Component | In UML, a replaceable part of a software system that offers services through interfaces and may need others. | EL16 Resource | 75 |
| `uml.device` | Device | In a UML deployment diagram, a physical machine, such as a server or phone, that runs software. | EL16 Resource | 72 |
| `uml.enumeration` | Enumeration | In UML, a type whose values are a fixed, named list, such as the days of the week. | EL07 Subject | 72 |
| `uml.executionenv` | Execution environment | In a UML deployment diagram, software that hosts other software inside a machine, such as an operating system or application server. | EL16 Resource | 72 |
| `uml.interface` | Interface | In UML, a named set of things a class promises it can do, without saying how it does them. | EL07 Subject | 73 |
| `uml.metaclass` | Metaclass | In a UML profile diagram, one of UML's own built-in kinds of element, such as Class, that a stereotype extends. | EL07 Subject | 71 |
| `uml.node` | Node | In a UML deployment diagram, a piece of hardware or a runtime place where software can be installed and run. | EL16 Resource | 72 |
| `uml.package` | Package | In UML, a folder-like box that groups related model elements and gives their names a shared home. | EL16 Resource | 73 |
| `uml.stereotype` | Stereotype | In a UML profile diagram, a custom label, shown in «guillemets», that adds a new flavour to an existing UML element. | EL07 Subject | 71 |
| `uml.subject` | Use-case subject | In a use-case diagram, the box that marks the edge of the system; its use cases sit inside, actors outside. | EL16 Resource | 73 |
| `uml.usecase` | Use case | In a use-case diagram, one goal a user can reach with the system, drawn as an oval with a short verb phrase. | EL07 Subject | 74 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `uml.access` | «access» | In UML, the source package uses the target's names privately, without passing them on to packages that import the source. | RL16 references | 10 |
| `uml.application` | «apply» | In UML, the source package uses the target profile, so the profile's stereotypes can be applied inside it. | RL79 applies-to | 7 |
| `uml.assembly` | Assembly connector | In UML, the source's need (socket) is plugged into the target's offer (lollipop), so the target serves the source. | RL34 connects | 8 |
| `uml.association` | Association | In UML, instances of the two classes are linked to each other; end labels can name roles and say how many. | RL17 associated | 10 |
| `uml.commpath` | Communication path | In a UML deployment diagram, the two nodes or devices can talk to each other, for example over a network. | RL34 connects | 8 |
| `uml.connector` | Connector | In a UML composite structure diagram, two parts inside a larger thing are wired together so they can communicate. | RL34 connects | 8 |
| `uml.delegation` | Delegation connector | In UML, requests reaching the source, usually an outer component's port, are passed on to the target part that does the work. | RL83 binds | 8 |
| `uml.dependency` | Dependency | In UML, the source relies on the target, so a change to the target may force a change to the source. | RL23 depends-on | 11 |
| `uml.deploy` | «deploy» | In a UML deployment diagram, the source software is installed on, and runs on, the target node or device. | RL60 deployed-on | 8 |
| `uml.extend` | «extend» | In a use-case diagram, the source use case adds optional behaviour to the target use case, only when a stated condition holds. | RL16 references | 10 |
| `uml.extension` | Extension | In a UML profile diagram, the source stereotype adds to the target metaclass; the filled triangle points at the metaclass. | RL16 references | 7 |
| `uml.flow` | Activity edge | In a UML activity or BPMN process, control passes from the source step to the target step once the source finishes. | RL25 flows-to | 14 |
| `uml.generalization` | Generalization | The source is a more specific kind of the target and inherits everything the target has; the hollow triangle points at the general one. | RL13 specializes | 22 |
| `uml.import` | «import» | In UML, the source package brings in the target's public names so it can use them without full paths, and passes them on. | RL16 references | 10 |
| `uml.include` | «include» | In a use-case diagram, the source use case always runs the target use case as one of its steps. | RL16 references | 10 |
| `uml.link` | Link | In a UML object diagram, two specific objects are connected, an actual instance of an association between their classes. | RL17 associated | 8 |
| `uml.manifest` | «manifest» | In a UML deployment diagram, the source file is the physical form of the target component or artifact. | RL14 realizes | 8 |
| `uml.merge` | «merge» | In UML, the source package absorbs the contents of the target package, combining same-named elements into one. | RL16 references | 10 |
| `uml.message` | Message | In a UML sequence or communication diagram, the source sends a message or call to the target. | RL25 flows-to | 15 |
| `uml.provided` | Provided interface | In UML, the source offers the target interface to others, drawn as a lollipop: a line ending in a small circle. | RL84 exposes | 10 |
| `uml.realization` | Realization | In UML, the source carries out what the target interface or specification promises; the dashed line's hollow triangle points at the promise. | RL14 realizes | 10 |
| `uml.required` | Required interface | In UML, the source needs the target interface to work, drawn as a socket: a half-circle cup at the source end. | RL23 depends-on | 10 |
| `uml.uses` | Participates in | In a use-case diagram, the source actor takes part in the target use case. | RL61 participates | 10 |

## Value stream map

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `vsm.control` | Production control | In a value stream map, the planning office or system that schedules the work and sends orders out to the steps. | EL17 Activity | 58 |
| `vsm.customer` | Customer / supplier | In a value stream map, the outside customer or supplier at either end of the stream, drawn as a factory shape. | EL16 Resource | 58 |
| `vsm.inventory` | Inventory | In a value stream map, a triangle showing goods waiting between steps, usually marked with how much is waiting. | EL16 Resource | 58 |
| `vsm.kaizen` | Kaizen burst | In a value stream map, a starburst marking a spot that needs improvement (kaizen means continuous improvement). | EL17 Activity | 58 |
| `vsm.operator` | Operator | In a value stream map, a person working at a process step, often drawn as a simple head-and-shoulders figure. | EL14 Actor | 58 |
| `vsm.process` | Process | In a value stream map, one step where work is done on the product, with a box below for times, staff and other figures. | EL17 Activity | 58 |
| `vsm.supermarket` | Supermarket | In a value stream map, a small, controlled store of parts that the next step takes from as needed and the earlier step refills. | EL16 Resource | 58 |

### Relations

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `vsm.einfo` | Electronic information | In a value stream map, information such as orders or schedules is sent electronically from the source to the target. | RL25 flows-to | 7 |
| `vsm.material` | Material flow | In a value stream map, physical goods move from the source to the target. | RL25 flows-to | 7 |
| `vsm.minfo` | Manual information | In a value stream map, information is passed by hand, such as on paper or by phone, from the source to the target. | RL25 flows-to | 7 |
| `vsm.pull` | Pull | In a value stream map, the target takes goods from the source only when it needs them, and the source then replaces them. | RL25 flows-to | 7 |
| `vsm.push` | Push | In a value stream map, the source makes goods and sends them on to the target whether or not the target needs them yet. | RL25 flows-to | 7 |

## Wireframe

### Elements

| Role | Name | Meaning | Core pattern | Profiles |
|---|---|---|---|---|
| `ui.button` | Wireframe button | In a wireframe, a rounded box with a title that a person presses to make something happen. | EL16 Resource | 60 |
| `ui.checkbox` | Wireframe checkbox | In a wireframe, a small square with its label that a person ticks on or off; drawn ticked when checked. | EL16 Resource | 60 |
| `ui.dropdown` | Wireframe dropdown | A single-choice drop-down control, drawn closed as a box showing its placeholder or first option, with a chevron. | EL16 Resource | 59 |
| `ui.frame` | Wireframe frame | In a wireframe (a rough sketch of a screen), the screen or panel that holds the controls drawn inside it. | EL04 Region | 60 |
| `ui.grid` | Wireframe grid | A data grid on a screen, drawn with a header row of column names (and optional type hints) over empty body rows. | EL16 Resource | 59 |
| `ui.image` | Wireframe image placeholder | In a wireframe, a box with a cross that holds the place of a picture, with any regions marked on it. | EL16 Resource | 60 |
| `ui.input` | Wireframe input | In a wireframe, a box where a person types text, drawn with its title and an optional grey hint. | EL16 Resource | 60 |
| `ui.label` | Wireframe label | In a wireframe, a piece of plain text on the screen, such as a heading or a caption. | EL16 Resource | 60 |
| `ui.list` | Wireframe list | In a wireframe, a box that shows a list of rows a person can read or pick from. | EL16 Resource | 60 |
| `ui.radio` | Wireframe radio | One choice of a mutually exclusive set, drawn as a circle with its label; the circle is filled when checked. | EL16 Resource | 59 |
| `ui.region` | Wireframe image region | A marked rectangular area of a screenshot or image, drawn as a dashed outline at its bounds within the image that lists it as a member. | EL16 Resource | 59 |
| `ui.tabs` | Wireframe tabs | A tab strip, drawn as a row of tab labels over a panel; the first tab is drawn as the active one. | EL16 Resource | 59 |
