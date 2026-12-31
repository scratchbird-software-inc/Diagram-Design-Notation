import { readFileSync } from 'node:fs';
const contracts = JSON.parse(readFileSync(new URL('../../../../standard/codex/profile-contracts.json', import.meta.url), 'utf8'));
export const graphFixtureProfiles = Object.keys(contracts).filter(id => ['graph', 'chen', 'sequence', 'timing', 'fishbone'].includes(contracts[id].projection) && !['sbn@1', 'mindmap.basic@1', 'concept.map@1'].includes(id));
const ref = id => ({ file: 'main.sbnd', id });
export const graphSemanticEndpointSource = `view Structure as uml.structure@2
    element House as uml.class
    element Room as uml.class
    connect House to Room as uml.association named Contains
        with
            qualifiers.source.mark filled-diamond
            qualifiers.target.navigable true

view Crowfoot as erd.crowfoot@1
    element Customer as entity
    element Order as entity
    connect Customer to Order as assoc named Orders
        with
            properties.source_mark one
            properties.target_mark zeromany
`;
export function createGraphFixture(profile) {
    const contract = contracts[profile];
    if (!contract || !graphFixtureProfiles.includes(profile)) throw new Error(`Not a retained graph profile: ${profile}`);
    let definitions = contract.primary_palette.map((role, i) => ({ id: 'node-' + i, name: role.split('.').at(-1) + ' ' + (i + 1), role, category: 'element', design: { state: 'draft' }, metadata: {} }));
    let nodes = definitions;
    const addEdge = (from, to, role, metadata = {}) => { const edge = { id: 'edge-' + definitions.length, name: 'Relation ' + definitions.length, title: 'supplied meaning', category: 'relation', role, endpoints: [{ definition: ref(from.id) }, { definition: ref(to.id) }], metadata }; definitions.push(edge); return edge; };
    nodes.forEach(node => {
        if (node.role === 'flow.gateway') node.metadata.x_gateway = { type: 'exclusive' };
        if (node.role === 'flow.start') node.metadata.x_event = { type: 'none', position: 'start' };
        if (node.role === 'flow.end') node.metadata.x_event = { type: 'none', position: 'end' };
        if (node.role === 'flow.intermediate') node.metadata.x_event = { type: 'timer', position: 'intermediate' };
        if (node.role === 'flow.choreotask') node.metadata.x_bands = ['Requester', 'Supplier'];
        if (node.role === 'epk.connector') node.metadata.x_epc = { operator: 'xor' };
        if (node.role === 'analysis.task') node.metadata.x_estimate = 3;
        if (node.role === 'req.requirement') node.metadata.x_requirement = { id: 'R-1', owner: 'Design', acceptance: 'Preserve source identity', state: 'required' };
        if (node.role === 'petri.place') node.metadata.x_petri = { tokens: 3 };
        if (node.role === 'vsm.process') node.metadata.x_vsm = { va: 2, nva: 5, unit: 'min' };
        if (node.role === 'network.rack') node.metadata.x_rack = { units: 12 };
        if (node.role === 'network.server' && profile === 'network.rack@1') node.metadata.x_rack = { unit: 3 };
        if (node.role === 'ladder.contact') node.metadata.x_contact = { form: 'nc' };
        if (node.role === 'ladder.coil') node.metadata.x_coil = { mode: 'set' };
        if (node.role === 'tree.gate') node.metadata.x_gate = { type: 'and' };
        if (node.role === 'family.person') { node.metadata.x_birth = 1980; node.metadata.x_death = 2020; }
    });
    if (nodes.length === 1) { definitions.push({ ...nodes[0], id: 'node-1', name: nodes[0].name + ' child', metadata: structuredClone(nodes[0].metadata) }); }
    if (profile === 'review.sheet@1') { definitions[0].metadata = { x_review: { kind: 'evidence' } }; definitions[1].metadata = { x_review: { kind: 'outcome' } }; }
    if (profile === 'burndown.chart@1') { definitions[0].metadata = { x_burndown: { day: '1', remaining: 8 } }; definitions[1].metadata = { x_burndown: { day: '2', remaining: 5 } }; }
    if (profile === 'dod.sheet@1') { definitions[0].metadata = { x_dod: { kind: 'evidence' } }; definitions[1].metadata = { x_dod: { kind: 'criterion' } }; }
    if (profile === 'retro.board@1') { definitions[0].metadata = { x_retro: { kind: 'contribution' } }; definitions[1].metadata = { x_retro: { kind: 'prompt' } }; }
    if (profile === 'daily.board@1') { definitions[0].metadata = { x_daily: { kind: 'impediment', status: 'open', raised: 'Day 1' } }; definitions[1].metadata = { x_daily: { kind: 'work' } }; }
    if (profile === 'ost.tree@1') { definitions[0].metadata = { x_ost: { kind: 'outcome' } }; definitions[1].metadata = { x_ost: { kind: 'opportunity', source: 'interview 1', evidence: 'customer' } }; }
    if (profile === 'impact.map@1') { definitions[0].metadata = { x_impact: { kind: 'goal', measure: 'missed visits per month' } }; definitions[1].metadata = { x_impact: { kind: 'actor' } }; }
    if (profile === 'exp.record@1') { definitions[0].metadata = { x_exp: { kind: 'hypothesis' } }; definitions[1].metadata = { x_exp: { kind: 'experiment' } }; }
    if (profile === 'okr.tree@1') { definitions[0].metadata = { x_okr: { kind: 'objective', owner: 'Team' } }; definitions[1].metadata = { x_okr: { kind: 'result', start: 0, current: 5, target: 10 } }; }
    if (profile === 'smap.map@1') { const second = { ...definitions[1], id: 'node-3', name: 'objective 2', metadata: { x_smap: { kind: 'objective' } } }; definitions[0].metadata = { x_smap: { kind: 'perspective' } }; definitions[1].metadata = { x_smap: { kind: 'objective', owner: 'Team' } }; definitions[0].members = [ref(definitions[1].id), ref(second.id)]; definitions.push(second); }
    if (profile === 'brain.record@1') { definitions[0].metadata = { x_brain: { kind: 'round' } }; definitions[1].metadata = { x_brain: { kind: 'idea', contributor: 'Ana', status: 'parked' } }; definitions[0].members = [ref(definitions[1].id)]; }
    if (profile === 'affinity.record@1') { definitions[0].metadata = { x_affinity: { kind: 'group' } }; definitions[1].metadata = { x_affinity: { kind: 'note', contributor: 'Ana', pin: 'Talk about this' } }; definitions[0].members = [ref(definitions[1].id)]; }
    if (profile === 'ngt.record@1') { definitions[0].metadata = { x_ngt: { kind: 'private' } }; definitions[1].metadata = { x_ngt: { kind: 'idea', by: 'Ana', clarification: 'Fewer steps', ranks: 'Ana:3, Ben:2' } }; definitions[0].members = [ref(definitions[1].id)]; }
    if (profile === 'mvote.record@1') { definitions[0].metadata = { x_mvote: { kind: 'round' } }; definitions[1].metadata = { x_mvote: { kind: 'item' } }; definitions[0].members = [ref(definitions[1].id)]; }
    if (profile === 'kano.model@1') { definitions[0].metadata = { x_kano: { kind: 'feature' } }; definitions[1].metadata = { x_kano: { kind: 'response', functional: 'like', dysfunctional: 'dislike', who: 'Ana' } }; definitions[0].members = [ref(definitions[1].id)]; }
    if (profile === 'process.discovery@1') { definitions[0].metadata = { x_pdiscovery: { kind: 'event', case: 'C-1', activity: 'Register', at: '2026-03-02T09:00' } }; definitions[1].metadata = { x_pdiscovery: { kind: 'event', case: 'C-1', activity: 'Approve', at: '2026-03-02T10:00' } }; }
    if (profile === 'role.resp@1') { definitions[0].metadata = { x_role: { kind: 'role', purpose: 'Does the work' } }; definitions[1].metadata = { x_role: { kind: 'responsibility', decision: 'decides' } }; for (const edge of definitions.filter(definition => definition.category === 'relation')) edge.metadata = { x_role: { kind: 'assign', raci: 'R' } }; }
    if (profile === 'cohort.retention@1') { definitions[0].metadata = { x_cohort: { kind: 'cohort', size: 100 } }; definitions[1].metadata = { x_cohort: { kind: 'period', period: 1, count: 40 } }; definitions[0].members = [ref(definitions[1].id)]; }
    if (profile === 'scenario.calc@1') { definitions[0].metadata = { x_scenario: { kind: 'scenario' } }; definitions[1].metadata = { x_scenario: { kind: 'observed', calc: 'total', value: 1, tool: 'Spreadsheet' } }; definitions[0].members = [ref(definitions[1].id)]; }
    if (profile === 'doc.howto@1') { definitions[0].metadata = { x_howto: { kind: 'alternative', use_when: 'The tool is missing' } }; definitions[1].metadata = { x_howto: { kind: 'step', order: 1, check: 'It starts' } }; definitions[0].members = [ref(definitions[1].id)]; }
    if (profile === 'attribution.record@1') { definitions[0].metadata = { x_attribution: { kind: 'journey', value: 100 } }; definitions[1].metadata = { x_attribution: { kind: 'touch', channel: 'Email', day: 1 } }; definitions[0].members = [ref(definitions[1].id)]; }
    if (profile === 'process.performance@1') definitions[0].metadata = { x_pperformance: { kind: 'event', case: 'C1', activity: 'Register', at: '2026-03-02T09:00' } };
    if (profile === 'org.change@1') { definitions[0].title = 'Move the old tickets'; definitions[1].title = 'Old tickets searchable?'; definitions[0].metadata = { x_orgchange: { kind: 'intervention', owner: 'Mira', due: 'May', status: 'planned' } }; definitions[1].metadata = { x_orgchange: { kind: 'concern', raised_by: 'Agents' } }; for (const edge of definitions.filter(definition => definition.category === 'relation')) edge.metadata = { x_orgchange: { kind: 'addresses' } }; }
    if (profile === 'olap.cube@1') { definitions[0].metadata = { x_olap: { kind: 'dimension' } }; definitions[1].metadata = { x_olap: { kind: 'member' } }; definitions[0].members = [ref(definitions[1].id)]; }
    if (profile === 'scor.map@1') { definitions[0].metadata = { x_scor: { category: 'plan' } }; definitions[1].metadata = { x_scor: { kind: 'process' } }; definitions[0].members = [ref(definitions[1].id)]; }
    if (profile === 'doc.publish@1') { definitions[0].metadata = { x_publish: { kind: 'profile', audiences: 'staff', policy: 'fail' } }; definitions[1].metadata = { x_publish: { kind: 'topic', required: 'yes' } }; }
    if (profile === 'procurement.flow@1') { definitions[0].metadata = { x_procurement: { kind: 'handoff' } }; definitions[1].metadata = { x_procurement: { kind: 'order' } }; definitions[0].members = [ref(definitions[1].id)]; }
    if (profile === 'production.flow@1') { definitions[0].metadata = { x_production: { kind: 'step' } }; definitions[1].metadata = { x_production: { kind: 'constraint', type: 'capacity' } }; definitions[0].members = [ref(definitions[1].id)]; }
    if (profile === 'wardley.map@1') { definitions[0].metadata = { x_wardley: { kind: 'need', evolution: 0.5 } }; definitions[1].metadata = { x_wardley: { kind: 'component', evolution: 0.5 } }; }
    if (profile === 'circular.returns@1') { definitions[0].metadata = { x_returns: { kind: 'reason' } }; definitions[1].metadata = { x_returns: { kind: 'product' } }; definitions[0].members = [ref(definitions[1].id)]; }
    if (profile === 'stock.flow@1') { definitions[0].metadata = { x_stock: { kind: 'stock', initial: 10 } }; definitions[1].metadata = { x_stock: { kind: 'cloud' } }; for (const edge of definitions.filter(definition => definition.category === 'relation')) edge.metadata = { x_stock: { rate: '1' } }; }
    if (profile === 'spag.diagram@1') { definitions[0].metadata = { x_spag: { kind: 'place' } }; definitions[1].metadata = { x_spag: { kind: 'place' } }; }
    if (profile === 'scen.board@1') { definitions[0].metadata = { x_scen: { kind: 'baseline' } }; definitions[1].metadata = { x_scen: { kind: 'assumption', label: 'Staff', value: '4 bakers' } }; definitions[0].members = [ref(definitions[1].id)]; }
    if (profile === 'dd.diamond@1') { const second = { ...definitions[1], id: 'node-3', name: 'record 2', metadata: { x_dd: { kind: 'concept' } } }; definitions[0].metadata = { x_dd: { kind: 'phase', phase: 'discover' } }; definitions[1].metadata = { x_dd: { kind: 'research', round: 'round 1' } }; definitions[0].members = [ref(definitions[1].id), ref(second.id)]; definitions.push(second); }
    if (profile === 'qfd.house@1') { const need = { ...definitions[1], id: 'node-3', name: 'need 1', metadata: { x_qfd: { kind: 'need', weight: 5, links: 'object 1:9, object 1 child:3' } } }; definitions[0].metadata = { x_qfd: { kind: 'characteristic', direction: 'up' } }; definitions[1].metadata = { x_qfd: { kind: 'characteristic', unit: 'mm' } }; definitions.push(need); }
    if (profile === 'check.sheet@1') { definitions[0].metadata = { x_check: { kind: 'category', counts: 'Mon:3, Tue:5' } }; }
    if (profile === 'spc.chart@1') { definitions[0].metadata = { x_spc: { label: 'A', value: 5 } }; definitions[1].metadata = { x_spc: { label: 'B', value: 6 } }; }
    if (profile === 'ooo.record@1') { const second = { ...definitions[1], id: 'node-3', name: 'entry 2', metadata: { x_ooo: { who: 'Ana and Ben' } } }, stage = { ...definitions[0], id: 'node-4', name: 'stage 2', metadata: { x_ooo: { kind: 'stage', stage: 'pairs' } }, members: [ref('node-3')] }; definitions[0].metadata = { x_ooo: { kind: 'stage', stage: 'solo' } }; definitions[1].metadata = { x_ooo: { who: 'Ana' } }; definitions[0].members = [ref(definitions[1].id)]; definitions.push(second, stage); }
    if (profile === 'qplan.sheet@1') { definitions[0].metadata = { x_qplan: { kind: 'step', characteristics: 'Hole diameter', methods: 'Gauge', criteria: '8.0 +/- 0.1', owner: 'Operator' } }; definitions[1].metadata = { x_qplan: { kind: 'step' } }; }
    if (profile === 'air.risk@1') { definitions[0].metadata = { x_air: { kind: 'stakeholder', interest: 'Reads the output' } }; definitions[1].metadata = { x_air: { kind: 'risk', stakeholders: definitions[0].name, response: 'mitigate', action: 'Review it', status: 'open' } }; }
    if (profile === 'cte.map@1') { definitions[0].metadata = { x_cte: { kind: 'control', id: 'C-1', review: 'draft' } }; definitions[1].metadata = { x_cte: { kind: 'evidence', id: 'E-1', source: 'Archive' } }; }
    if (profile === 'req.board@1') { definitions[0].metadata = { x_req: { kind: 'request', id: 'REQ-1', requester: 'Ana', owner: 'Ben', needs: 'Form; Approval', provided: 'Form', stage: 'received', evidence: 'Ticket 1' } }; definitions[1].metadata = { x_req: { kind: 'request', id: 'REQ-2' } }; }
    if (profile === 'chg.log@1') { definitions[0].metadata = { x_chg: { kind: 'change', id: 'CHG-1', plan: 'Apply the update', criteria: 'Tests pass', met: 'Tests pass', approvals: 'Ana: approved', status: 'approved' } }; }
    if (profile === 'slr.review@1') { definitions[0].metadata = { x_slr: { kind: 'objective', id: 'SLO-1', window: 'Month', target: 99.9, goal: 'atleast', observed: 99.95, unit: '%' } }; }
    if (profile === 'mon.board@1') { definitions[0].metadata = { x_mon: { kind: 'source', value: 42, unit: '%', age: 3, warn: 70, crit: 90 } }; definitions[1].metadata = { x_mon: { kind: 'event', time: '21:30', severity: 'info' } }; }
    if (profile === 'pm.record@1') { definitions[0].metadata = { x_pm: { kind: 'event', time: '09:00', source: 'Monitoring' } }; definitions[1].metadata = { x_pm: { kind: 'factor', category: 'Process', evidence: 'Ticket 1' } }; }
    if (profile === 'sup.record@1') { definitions[0].metadata = { x_sup: { kind: 'commitment', id: 'C-1', party: 'Buyer', status: 'open', agreed: 'none' } }; definitions[1].metadata = { x_sup: { kind: 'issue', id: 'I-1', status: 'open' } }; }
    if (profile === 'val.plan@1') { definitions[0].metadata = { x_val: { kind: 'stakeholder', concern: 'It must be quick' } }; definitions[1].metadata = { x_val: { kind: 'scenario', id: 'S-1', stakeholders: definitions[0].name, criteria: 'Works; Is fast', met: 'Works', observed: 'Seen', result: 'passed' } }; }
    if (profile === 'runlin.record@1') { definitions[0].metadata = { x_runlin: { kind: 'job', id: 'J-1' } }; definitions[1].metadata = { x_runlin: { kind: 'dataset', id: 'D-1' } }; }
    if (profile === 'prov.record@1') { definitions[0].metadata = { x_prov: { kind: 'entity', id: 'E-1' } }; definitions[1].metadata = { x_prov: { kind: 'activity', id: 'T-1' } }; }
    if (profile === 'term.glossary@1') { definitions[0].metadata = { x_term: { kind: 'term', id: 'T-1', definition: 'A thing', status: 'draft' } }; definitions[1].metadata = { x_term: { kind: 'term', id: 'T-2', definition: 'Another thing', broader: definitions[0].name } }; }
    if (profile === 'rbac.record@1') { definitions[0].metadata = { x_rbac: { kind: 'role', id: 'R-1', holders: 'Ana; Ben' } }; definitions[1].metadata = { x_rbac: { kind: 'resource', id: 'S-1' } }; }
    if (profile === 'rrp.plan@1') { definitions[0].metadata = { x_rrp: { kind: 'plan', id: 'R-01', response: 'mitigate', owner: 'Ana', trigger: 'It happens', actions: 'Do it; Check it', before: 'high', after: 'low', status: 'active' } }; definitions[1].metadata = { x_rrp: { kind: 'plan', id: 'R-02', response: 'accept', accepted_by: 'Ben' } }; }
    if (profile === 'csf.profile@1') { definitions[0].metadata = { x_csf: { kind: 'outcome', outcome: 'GV.OC-01', current: 'partial', target: 'implemented' } }; definitions[1].metadata = { x_csf: { kind: 'outcome', outcome: 'GV.OC-02' } }; }
    if (profile === 'adr.log@1') { definitions[0].metadata = { x_adr: { number: 'ADR-002', status: 'accepted', context: 'Why', decision: 'What', alternatives: 'A; B' } }; definitions[1].metadata = { x_adr: { number: 'ADR-001', status: 'superseded', context: 'Why', decision: 'Old' } }; }
    if (profile === 'pdpc.chart@1') { definitions[0].metadata = { x_pdpc: { kind: 'objective' } }; definitions[1].metadata = { x_pdpc: { kind: 'step' } }; }
    if (profile === 'decision.history@1') definitions[1].role = 'container';
    nodes = [...definitions];
    if (contract.projection === 'sequence') { definitions = nodes = nodes.slice(0, 3); const participants = nodes.filter(node => node.role !== 'msc.hmscref'); addEdge(participants[0], participants[1], 'uml.message', { x_message: { sort: 'synch', seq: '1' } }); addEdge(participants[1], participants[0], 'uml.message', { x_message: { sort: 'reply', seq: '2' } }); }
    else if (contract.projection === 'timing') { definitions = nodes = nodes.slice(0, 2); nodes.forEach(node => { node.metadata.x_states = [{ at: 0, state: 'idle' }, { at: 2, state: 'active' }, { at: 7, state: 'idle' }]; }); addEdge(nodes[0], nodes[1], 'uml.message', { x_message: { at: 2 } }); }
    else if (profile === 'tm.model@1') { const second = { ...definitions[1], id: 'node-3', name: 'asset 2', metadata: { x_tm: { kind: 'asset', type: 'store' } } }; definitions[0].metadata = { x_tm: { kind: 'boundary' } }; definitions[1].metadata = { x_tm: { kind: 'asset', type: 'process' } }; definitions[0].members = [ref(definitions[1].id)]; definitions.splice(2, definitions.length - 2, second); addEdge(definitions[1], second, 'assoc', { x_tm: { kind: 'flow', name: 'save', data: 'order', protocol: 'SQL' } }); }
    else if (profile === 'fishbone.basic@1') { const effect = nodes.find(n => n.role === 'quality.effect'), category = nodes.find(n => n.role === 'quality.category'), cause = nodes.find(n => n.role === 'quality.cause'); addEdge(category, effect, 'quality.cause'); addEdge(cause, category, 'quality.cause'); }
    else for (const relation of contract.relation_endpoint_contracts.slice(0, 3)) {
        const source = nodes.find(n => relation.source_roles.includes(n.role)), target = nodes.find(n => relation.target_roles.includes(n.role) && n !== source) ?? nodes.find(n => relation.target_roles.includes(n.role));
        if (source && target && (source !== target || relation.self_allowed)) { const edge = addEdge(source, target, relation.role); if (profile === 'erd.crowfoot@1') edge.properties = { source_mark: 'one', target_mark: 'zeromany' }; }
    }
    if (profile === 'qfd.house@1') for (const edge of definitions.filter(definition => definition.category === 'relation')) edge.metadata = { x_qfd: { correlation: 'positive' } };
    if (profile === 'stakeholder.map@1') for (const d of definitions) d.metadata = d.category === 'relation' ? { x_stakeholder: { type: 'works with' } } : d.role === 'object' ? { x_stakeholder: { x: 3, y: 4 } } : d.metadata;
    if (profile === 'calendar.events@1') for (const d of definitions) if (d.role === 'object') d.metadata = { x_calevent: { title: 'Release', start: '2026-03-02', kind: 'release', status: 'planned' } };
    if (profile === 'emissions.inventory@1') for (const d of definitions) d.metadata = d.category === 'relation' ? { x_emissions: { kind: 'uses' } } : d.role === 'object' ? { x_emissions: { kind: 'activity', scope: 1, amount: 10, unit: 'kWh', evidence: 'Meter reading' } } : d.metadata;
    if (profile === 'causal.loop@1') for (const edge of definitions.filter(definition => definition.category === 'relation')) edge.metadata = { x_causal: { polarity: 'positive' } };
    if (profile === 'wardley.map@1') for (const edge of definitions.filter(definition => definition.category === 'relation')) edge.metadata = { x_wardley: { kind: 'dependency' } };
    if (profile === 'spag.diagram@1') for (const edge of definitions.filter(definition => definition.category === 'relation')) edge.metadata = { x_spag: { kind: 'step', path: 'current', order: 1 } };
    if (profile === 'smap.map@1') for (const edge of definitions.filter(definition => definition.category === 'relation')) edge.metadata = { x_smap: { hypothesis: 'supplied belief' } };
    if (profile === 'dd.diamond@1') for (const edge of definitions.filter(definition => definition.category === 'relation')) edge.metadata = { x_dd: { why: 'supplied reason' } };
    if (contract.projection === 'chen') {
        nodes.forEach((node, i) => { const field = { id: 'field-' + i, name: 'identifier ' + i, category: 'element', role: 'field', content: { parent: ref(node.id), ordinal: 0 }, metadata: { x_chen: { key: true } } }; node.members = [ref(field.id)]; definitions.push(field); });
    }
    if (profile.startsWith('uml.structure') || profile.startsWith('sysml.') || profile.startsWith('soaml.')) {
        const classifier = nodes.find(n => !/actor|usecase|state|flow/.test(n.role));
        if (classifier) { const field = { id: 'member-field', name: 'identifier', category: 'element', role: 'field', content: { parent: ref(classifier.id), ordinal: 0, datatype: 'string' }, metadata: { x_member: { kind: 'attribute', visibility: 'private' } } }; classifier.members = [ref(field.id)]; definitions.push(field); }
    }
    // Supply semantic witnesses, not merely palette endpoints: delegation starts
    // at an owned port; generalizations retain classifier kind; v1 constraints
    // have exactly two incident bindings.
    for (const edge of definitions.filter(definition => definition.category === 'relation')) {
        if (edge.role === 'uml.delegation') {
            const owner = definitions.find(definition => definition.id === edge.endpoints[0].definition.id), port = { id: 'delegation-port-' + edge.id, name: 'Delegating port', role: 'core::Port', category: 'element', content: { owner: ref(owner.id), direction: 'output' } };
            owner.members = [...(owner.members ?? []), ref(port.id)]; definitions.push(port); edge.endpoints[0].member = ref(port.id);
        }
        if (edge.role === 'uml.generalization') {
            const source = definitions.find(definition => definition.id === edge.endpoints[0].definition.id), target = definitions.find(definition => definition.id === edge.endpoints[1].definition.id);
            if (source.role !== target.role) { const sameKind = { ...structuredClone(source), id: 'general-' + edge.id, name: 'General ' + source.name }; delete sameKind.members; definitions.push(sameKind); edge.endpoints[1].definition = ref(sameKind.id); }
        }
    }
    if (profile === 'sysml.parametric@1') {
        const constraint = definitions.find(definition => definition.role === 'sysml.constraint'), incident = definitions.filter(definition => definition.category === 'relation' && definition.endpoints.some(endpoint => endpoint.definition.id === constraint.id));
        for (const extra of incident.slice(2)) definitions.splice(definitions.indexOf(extra), 1);
    }
    const selected = definitions.filter(n => n.role !== 'field' && n.role !== 'core::Port').map(n => ref(n.id));
    const view = { id: 'view', name: 'Example ' + profile, profile, design: { state: 'draft' }, selection: { include: selected } };
    if (profile === 'network.rack@1') { const rack = nodes.find(node => node.role === 'network.rack'), devices = nodes.filter(node => node.metadata.x_rack?.unit); view.regions = [{ id: 'rack-region', scope: ref(rack.id), members: devices.map(node => ref(node.id)) }]; }
    if (profile === 'process.conformance@1') { definitions[0].title = 'Received'; definitions[1].title = 'Paid'; definitions[0].metadata = { x_pconformance: { kind: 'state', initial: 'yes' } }; definitions[1].metadata = { x_pconformance: { kind: 'state', final: 'yes' } }; for (const edge of definitions.filter(definition => definition.category === 'relation')) edge.metadata = { x_pconformance: { kind: 'step', activity: 'Pay' } }; }
    if (profile === 'capability.plan@1') { definitions[0].metadata = { x_capability: { kind: 'capability', current: 'Basic', target: 'Strong' } }; definitions[1].metadata = { x_capability: { kind: 'evidence', source: 'Review' } }; definitions[0].members = [ref(definitions[1].id)]; view.projection = { ...view.projection, options: { ...(view.projection?.options ?? {}), levels: 'Basic; Working; Strong' } }; }
    if (profile === 'bim.issues@1') { definitions[0].metadata = { x_bcf: { kind: 'topic', status: 'open', creator: 'Ana', created: '2026-01-05' } }; definitions[1].metadata = { x_bcf: { kind: 'comment', author: 'Ana', at: '2026-01-05T09:00' } }; definitions[0].members = [ref(definitions[1].id)]; }
    if (profile === 'doc.reference@1') { definitions[0].metadata = { x_refdoc: { kind: 'section' } }; definitions[1].metadata = { x_refdoc: { kind: 'entry', type: 'text', definition: 'A definition' } }; definitions[0].members = [ref(definitions[1].id)]; }
    if (profile === 'bim.requirements@1') { definitions[0].metadata = { x_ids: { kind: 'spec', ifc_version: 'IFC4' } }; definitions[1].metadata = { x_ids: { kind: 'facet', side: 'applicability', facet_type: 'entity', name: 'IFCWALL' } }; definitions[0].members = [ref(definitions[1].id)]; }
    if (profile === 'doc.tutorial@1') { definitions[0].metadata = { x_tutorial: { kind: 'tutorial' } }; definitions[1].metadata = { x_tutorial: { kind: 'step', order: 1 } }; definitions[0].members = [ref(definitions[1].id)]; }

    if (profile === 'doc.explain@1') { definitions[0].title = 'A repeated read'; definitions[0].metadata = { x_explain: { kind: 'evidence', source: 'Benchmark run' } }; definitions[1].title = 'Reads repeat'; definitions[1].metadata = { x_explain: { kind: 'rationale', text: 'The same data is read again and again.' } }; for (const edge of definitions.filter(definition => definition.category === 'relation')) edge.metadata = { x_explain: { kind: 'supports' } }; }

    if (profile === 'doc.topicmap@1') { definitions[0].metadata = { x_topicmap: { kind: 'map', id: 'guide' } }; definitions[1].metadata = { x_topicmap: { kind: 'topic', id: 'intro', body: 'Text.' } }; }

    if (profile === 'decision.history@1') { definitions[0].title = 'Move the list'; definitions[0].metadata = { x_decision: { kind: 'decision', date: '2026-01-14', status: 'proposed', question: 'Should the list move?' } }; definitions[1].title = 'Keep the list'; definitions[1].metadata = { x_decision: { kind: 'decision', date: '2025-06-02', status: 'superseded', question: 'Where does the list live?' } }; }
    const document = { version: 'sbnd_v1.00', definitions, views: [view], appearances: [] };
    const snapshot = { contract: 'sbnd_v1.00', rootFile: 'main.sbnd', revision: { model: '1', sources: { 'main.sbnd': '1' }, data: {} }, versions: { api: '1.0', language: 'sbnd_v1.00', defaults: 'sbnd_v1.00', packs: {} }, semanticFingerprint: 'graph-fixture-' + profile, coverage: { scope: { kind: 'workarea' }, complete: true, checked: [], unavailable: [] }, normalized: { version: 'sbnd_v1.00', entry: 'main.sbnd', files: [{ location: 'main.sbnd', document }] } };
    return { snapshot, document, view, definitions };
}
