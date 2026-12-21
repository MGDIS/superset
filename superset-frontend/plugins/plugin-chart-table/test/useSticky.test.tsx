/**
 * Licensed to the Apache Software Foundation (ASF) under one
 * or more contributor license agreements.  See the NOTICE file
 * distributed with this work for additional information
 * regarding copyright ownership.  The ASF licenses this file
 * to you under the Apache License, Version 2.0 (the
 * "License"); you may not use this file except in compliance
 * with the License.  You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */
import '@testing-library/jest-dom';
import { Profiler } from 'react';
import { act, render } from '@testing-library/react';
import { Column } from 'react-table';
import DataTable from '../src/DataTable';

jest.mock('../src/DataTable/utils/getScrollBarSize', () => ({
  __esModule: true,
  default: jest.fn(() => 15),
}));

// jsdom does not compute any layout: the layout properties read by the sticky
// header are simulated here, from the shape of the rendered elements
const WIDTH = 585;
const HEIGHT = 300;
const THEAD_HEIGHT = 40;
const TFOOT_HEIGHT = 30;
const ROW_HEIGHT = 30;
const COLUMN_WIDTH = 100;

type Layout = {
  // layout width of the scrollable body, scrollbar included
  bodyOffsetWidth: number;
  // width of the scrollable body, scrollbar excluded
  bodyClientWidth: number;
};

let layout: Layout;

const isScrollableBody = (element: Element) =>
  element.parentElement?.getAttribute('role') === 'table' &&
  !!element.querySelector('table > colgroup') &&
  !!element.querySelector('table > tbody');

const getDescriptor = (prototype: object, name: string) =>
  Object.getOwnPropertyDescriptor(prototype, name);

const originalDescriptors = {
  offsetWidth: getDescriptor(HTMLElement.prototype, 'offsetWidth'),
  clientWidth: getDescriptor(Element.prototype, 'clientWidth'),
  clientHeight: getDescriptor(Element.prototype, 'clientHeight'),
  getBoundingClientRect: getDescriptor(
    Element.prototype,
    'getBoundingClientRect',
  ),
};

function restoreDescriptor(
  prototype: object,
  name: keyof typeof originalDescriptors,
) {
  const descriptor = originalDescriptors[name];
  if (descriptor) {
    Object.defineProperty(prototype, name, descriptor);
  }
}

function simulateLayout() {
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
    configurable: true,
    get(this: HTMLElement) {
      return isScrollableBody(this) ? layout.bodyOffsetWidth : 0;
    },
  });
  Object.defineProperty(Element.prototype, 'clientWidth', {
    configurable: true,
    get(this: Element) {
      return isScrollableBody(this) ? layout.bodyClientWidth : 0;
    },
  });
  Object.defineProperty(Element.prototype, 'clientHeight', {
    configurable: true,
    get(this: Element) {
      switch (this.tagName) {
        case 'THEAD':
          return THEAD_HEIGHT;
        case 'TFOOT':
          return TFOOT_HEIGHT;
        case 'TABLE': {
          const rows = this.querySelectorAll('tbody tr').length;
          const hasFooter = !!this.querySelector('tfoot');
          return (
            THEAD_HEIGHT + rows * ROW_HEIGHT + (hasFooter ? TFOOT_HEIGHT : 0)
          );
        }
        default:
          return 0;
      }
    },
  });
  Object.defineProperty(Element.prototype, 'getBoundingClientRect', {
    configurable: true,
    value(this: Element) {
      const width = this.tagName === 'TH' ? COLUMN_WIDTH : 0;
      return { width, height: 0, top: 0, left: 0, right: width, bottom: 0 };
    },
  });
}

type ResizeObserverMock = {
  callback: () => void;
  disconnected: boolean;
};
let resizeObservers: ResizeObserverMock[] = [];
const OriginalResizeObserver = window.ResizeObserver;

class MockResizeObserver {
  private readonly entry: ResizeObserverMock;

  constructor(callback: () => void) {
    this.entry = { callback, disconnected: false };
    resizeObservers.push(this.entry);
  }

  // eslint-disable-next-line class-methods-use-this
  observe() {}

  // eslint-disable-next-line class-methods-use-this
  unobserve() {}

  disconnect() {
    this.entry.disconnected = true;
  }
}

const notifyResize = () =>
  act(() => {
    resizeObservers
      .filter(({ disconnected }) => !disconnected)
      .forEach(({ callback }) => callback());
  });

// the sticky table expects cell renderers that return the <th> and <td> nodes
const HeaderCell = ({ column }: { column: { id: string } }) => (
  <th>{column.id}</th>
);
const BodyCell = ({ value }: { value: string }) => <td>{value}</td>;
const FooterCell = ({ column }: { column: { id: string } }) => (
  <td>{`total ${column.id}`}</td>
);

const KEYS = ['a', 'b', 'c', 'd', 'e'] as const;
type TableRow = Record<(typeof KEYS)[number], string>;

const columns = (withFooter: boolean): Column<TableRow>[] =>
  KEYS.map(key => ({
    Header: HeaderCell,
    Cell: BodyCell,
    accessor: key,
    ...(withFooter ? { Footer: FooterCell } : {}),
  }));

const rows = (count: number): TableRow[] =>
  Array.from({ length: count }, (_, index) => ({
    a: `a${index}`,
    b: `b${index}`,
    c: `c${index}`,
    d: `d${index}`,
    e: `e${index}`,
  }));

// 3 rows fit in the table viewport: no vertical scrollbar is predicted
const SHORT_TABLE_ROWS = 3;
// 20 rows exceed the table viewport: a vertical scrollbar is predicted
const TALL_TABLE_ROWS = 20;

const onRender = jest.fn();

function renderTable({
  rowCount,
  withFooter = false,
}: {
  rowCount: number;
  withFooter?: boolean;
}) {
  const result = render(
    <Profiler id="table" onRender={onRender}>
      <DataTable
        sticky
        columns={columns(withFooter)}
        data={rows(rowCount)}
        width={WIDTH}
        height={HEIGHT}
        pageSize={0}
        searchInput={false}
        selectPageSize={false}
        rowCount={rowCount}
        serverPaginationData={{}}
        onServerPaginationChange={jest.fn()}
        onColumnOrderChange={jest.fn()}
      />
    </Profiler>,
  );
  const table = result.container.querySelector<HTMLElement>('[role="table"]');
  if (!table) {
    throw new Error('the sticky table was not rendered');
  }
  const [header, body, footer] = Array.from(table.children) as HTMLElement[];
  return { ...result, header, body, footer: withFooter ? footer : undefined };
}

beforeEach(() => {
  layout = { bodyOffsetWidth: WIDTH, bodyClientWidth: WIDTH };
  resizeObservers = [];
  onRender.mockClear();
  simulateLayout();
  window.ResizeObserver =
    MockResizeObserver as unknown as typeof window.ResizeObserver;
});

afterEach(() => {
  restoreDescriptor(HTMLElement.prototype, 'offsetWidth');
  restoreDescriptor(Element.prototype, 'clientWidth');
  restoreDescriptor(Element.prototype, 'clientHeight');
  restoreDescriptor(Element.prototype, 'getBoundingClientRect');
  window.ResizeObserver = OriginalResizeObserver;
});

describe('useSticky header width', () => {
  it('renders a header and a body of the same width without any scrollbar', () => {
    const { header, body } = renderTable({ rowCount: SHORT_TABLE_ROWS });

    expect(header).toHaveStyle({ width: `${WIDTH}px` });
    expect(body).toHaveStyle({ width: `${WIDTH}px` });
  });

  it('follows a vertical scrollbar that was not predicted', () => {
    // the table is short enough to predict no scrollbar, but the browser
    // renders one anyway: the body is narrower than its box
    layout = { bodyOffsetWidth: WIDTH, bodyClientWidth: WIDTH - 15 };

    const { header } = renderTable({ rowCount: SHORT_TABLE_ROWS });

    expect(header).toHaveStyle({ width: `${WIDTH - 15}px` });
  });

  it('applies the measured width to the footer too', () => {
    layout = { bodyOffsetWidth: WIDTH, bodyClientWidth: WIDTH - 15 };

    const { header, footer } = renderTable({
      rowCount: SHORT_TABLE_ROWS,
      withFooter: true,
    });

    expect(header).toHaveStyle({ width: `${WIDTH - 15}px` });
    expect(footer).toHaveStyle({ width: `${WIDTH - 15}px` });
  });

  it('follows the width of a scrollbar narrower than the default one', () => {
    layout = { bodyOffsetWidth: WIDTH, bodyClientWidth: WIDTH - 8 };

    const { header } = renderTable({ rowCount: SHORT_TABLE_ROWS });

    expect(header).toHaveStyle({ width: `${WIDTH - 8}px` });
  });

  it('keeps the header as narrow as the body when a predicted scrollbar is rendered', () => {
    layout = { bodyOffsetWidth: WIDTH, bodyClientWidth: WIDTH - 15 };

    const { header } = renderTable({ rowCount: TALL_TABLE_ROWS });

    expect(header).toHaveStyle({ width: `${WIDTH - 15}px` });
  });

  it('does not reserve room for a scrollbar that overlays the content', () => {
    // a vertical scrollbar is predicted but the browser draws it over the
    // content: the body keeps its whole width
    layout = { bodyOffsetWidth: WIDTH, bodyClientWidth: WIDTH };

    const { header } = renderTable({ rowCount: TALL_TABLE_ROWS });

    expect(header).toHaveStyle({ width: `${WIDTH}px` });
  });

  it('falls back on the predicted scrollbar while the body is not laid out', () => {
    // an element that is not displayed reports zero sizes
    layout = { bodyOffsetWidth: 0, bodyClientWidth: 0 };

    expect(renderTable({ rowCount: TALL_TABLE_ROWS }).header).toHaveStyle({
      width: `${WIDTH - 15}px`,
    });
    expect(renderTable({ rowCount: SHORT_TABLE_ROWS }).header).toHaveStyle({
      width: `${WIDTH}px`,
    });
  });

  it('still measures after each render when ResizeObserver is not available', () => {
    window.ResizeObserver = undefined as unknown as typeof ResizeObserver;
    layout = { bodyOffsetWidth: WIDTH, bodyClientWidth: WIDTH - 15 };

    const { header } = renderTable({ rowCount: SHORT_TABLE_ROWS });

    expect(header).toHaveStyle({ width: `${WIDTH - 15}px` });
    expect(resizeObservers).toHaveLength(0);
  });

  it('measures again when the body is resized', () => {
    const { header } = renderTable({ rowCount: SHORT_TABLE_ROWS });
    expect(header).toHaveStyle({ width: `${WIDTH}px` });

    // content grows after the first layout, a scrollbar shows up
    layout = { bodyOffsetWidth: WIDTH, bodyClientWidth: WIDTH - 15 };
    notifyResize();
    expect(header).toHaveStyle({ width: `${WIDTH - 15}px` });

    // and goes away again
    layout = { bodyOffsetWidth: WIDTH, bodyClientWidth: WIDTH };
    notifyResize();
    expect(header).toHaveStyle({ width: `${WIDTH}px` });
  });

  it('does not render again when the measured width does not change', () => {
    layout = { bodyOffsetWidth: WIDTH, bodyClientWidth: WIDTH - 15 };
    const { header } = renderTable({ rowCount: SHORT_TABLE_ROWS });
    const renderCount = onRender.mock.calls.length;

    notifyResize();
    notifyResize();

    expect(header).toHaveStyle({ width: `${WIDTH - 15}px` });
    expect(onRender).toHaveBeenCalledTimes(renderCount);
  });

  it('stops observing the body when unmounted', () => {
    const { unmount } = renderTable({ rowCount: SHORT_TABLE_ROWS });
    expect(resizeObservers.some(({ disconnected }) => !disconnected)).toBe(
      true,
    );

    unmount();

    expect(resizeObservers.every(({ disconnected }) => disconnected)).toBe(
      true,
    );
  });
});
