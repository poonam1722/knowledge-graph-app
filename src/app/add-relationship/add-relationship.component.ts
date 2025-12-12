import { AfterViewInit, Component, ElementRef, ViewChild } from '@angular/core';
import * as cytoscape from 'cytoscape';
import type { Core } from 'cytoscape';


interface Relationship {
  entity1: string;
  relationship: string;
  entity2: string;
}

@Component({
  selector: 'app-add-relationship',
  templateUrl: './add-relationship.component.html',
  styleUrls: ['./add-relationship.component.css']
})
export class AddRelationshipComponent implements AfterViewInit {
  @ViewChild('cyContainer', { static: false }) cyContainer!: ElementRef<HTMLDivElement>;

  entity1 = '';
  relationship = '';
  entity2 = '';
  file: File | null = null;
  relationships: Relationship[] = [];
  uploadStatus = '';

  private cy!: Core;

  ngAfterViewInit(): void {
    // initial sample data
    this.relationships = [
      { entity1: 'Delhi', relationship: 'connected_to', entity2: 'Mumbai' },
      { entity1: 'Mumbai', relationship: 'connected_to', entity2: 'Bangalore' },
      { entity1: 'Delhi', relationship: 'has_airport', entity2: 'Indira Gandhi Airport' }
    ];

    this.initCy();
    this.updateGraph();
  }

private initCy() {
  const cyFn = (cytoscape as any).default ?? cytoscape;  // pick the callable export

  this.cy = cyFn({
    container: this.cyContainer.nativeElement,
    elements: [],
    style: [
      {
        selector: 'node',
        style: {
          'background-color': '#007bff',
          'label': 'data(label)',
          'color': '#ffffff',
          'text-valign': 'center',
          'text-halign': 'center',
          'width': 40,
          'height': 40,
          'font-size': '10px'
        }
      },
      {
        selector: 'edge',
        style: {
          'width': 2,
          'line-color': '#28a745',
          'target-arrow-color': '#28a745',
          'target-arrow-shape': 'triangle',
          'curve-style': 'bezier',
          'label': 'data(label)',
          'font-size': '9px',
          'text-rotation': 'autorotate'
        }
      }
    ],
    layout: { name: 'cose' }
  });
}


  private buildElements() {
    const elements: any[] = [];
    const nodes = new Set<string>();

    this.relationships.forEach(rel => {
      nodes.add(rel.entity1);
      nodes.add(rel.entity2);
      elements.push({
        data: {
          id: `${rel.entity1}-${rel.relationship}-${rel.entity2}`,
          source: rel.entity1,
          target: rel.entity2,
          label: rel.relationship
        },
        group: 'edges'
      });
    });

    nodes.forEach(n => {
      elements.push({
        data: { id: n, label: n },
        group: 'nodes'
      });
    });

    return elements;
  }

  private updateGraph() {
    if (!this.cy) return;
    const elements = this.buildElements();
    this.cy.elements().remove();
    this.cy.add(elements);
    this.cy.layout({ name: 'cose' }).run();
    this.cy.fit();
  }

  addRelationship() {
    const rel: Relationship = {
      entity1: this.entity1.trim(),
      relationship: this.relationship.trim(),
      entity2: this.entity2.trim()
    };
    if (!rel.entity1 || !rel.relationship || !rel.entity2) {
      this.uploadStatus = 'Fill all three fields.';
      return;
    }

    this.relationships.push(rel);
    this.updateGraph();
    this.entity1 = this.relationship = this.entity2 = '';
    this.uploadStatus = 'Relationship added.';
    setTimeout(() => (this.uploadStatus = ''), 2000);
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    this.file = input.files && input.files.length ? input.files[0] : null;
  }

  uploadCSV() {
    if (!this.file) return;

    const reader = new FileReader();
    reader.onload = e => {
      const text = (e.target as FileReader).result as string;
      const lines = text.split('\n').map(l => l.trim()).filter(l => l);
      // assume header: entity1,relationship,entity2
      const dataLines = lines[0].toLowerCase().includes('entity1') ? lines.slice(1) : lines;

      dataLines.forEach(line => {
        const [e1, rel, e2] = line.split(',').map(s => s?.trim());
        if (e1 && rel && e2) {
          this.relationships.push({ entity1: e1, relationship: rel, entity2: e2 });
        }
      });

      this.updateGraph();
      this.uploadStatus = 'CSV imported.';
      this.file = null;
      setTimeout(() => (this.uploadStatus = ''), 2000);
    };
    reader.readAsText(this.file);
  }
}
