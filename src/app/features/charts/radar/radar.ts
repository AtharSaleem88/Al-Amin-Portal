import { Component } from '@angular/core';
import type { ChartOptions } from '@common/apexchart.model';
import { UIExamplesList } from '@component/ui-examples-list/ui-examples-list';
import { NgApexchartsModule } from 'ng-apexcharts';

@Component({
  selector: 'app-radar',
  standalone: true,
  imports: [UIExamplesList,NgApexchartsModule],
  templateUrl: './radar.html',
  styles: ``
})
export class Radar {
  title="radar charts"
  radarChart: Partial<ChartOptions> = {
    chart: {
      height: 350,
      type: 'radar',
      toolbar: {
        show: false,
      },
    },
    series: [
      {
        name: 'Series 1',
        data: [80, 50, 30, 40, 100, 20],
      },
    ],
    colors: ['#9F85BD'],
    labels: ['January', 'February', 'March', 'April', 'May', 'June'],
  }

  polygonradarChart: Partial<ChartOptions> = {
    chart: {
      height: 350,
      type: 'radar',
      toolbar: {
        show: false,
      },
    },
    series: [
      {
        name: 'Series 1',
        data: [20, 100, 40, 30, 50, 80, 33],
      },
    ],
    labels: [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ],
    plotOptions: {
      radar: {
        size: 140,
      },
    },
    colors: ['#F89C24'],
    markers: {
      size: 4,
      colors: ['#fff'],
      strokeWidth: 2,
    },
    yaxis: {
      tickAmount: 7,
    },
  }

  multipleradarChart: Partial<ChartOptions> = {
    chart: {
      height: 350,
      type: 'radar',
      toolbar: {
        show: false,
      },
    },
    series: [
      {
        name: 'Series 1',
        data: [80, 50, 30, 40, 100, 20],
      },
      {
        name: 'Series 2',
        data: [20, 30, 40, 80, 20, 80],
      },
      {
        name: 'Series 3',
        data: [44, 76, 78, 13, 43, 10],
      },
    ],
    stroke: {
      width: 0,
    },
    fill: {
      opacity: 0.4,
    },
    markers: {
      size: 0,
    },
    legend: {
      offsetY: -10,
    },
    colors: ['#53174D', '#53174D', '#9F85BD'],
    labels: ['2011', '2012', '2013', '2014', '2015', '2016'],
  }

  changeTraffic() {
    setTimeout(() => {
      this.multipleradarChart.series = [
        {
          name: 'Series 1',
          data: randomSeries(),
        },
        {
          name: 'Series 2',
          data: randomSeries(),
        },
        {
          name: 'Series 3',
          data: randomSeries(),
        },
      ]
    }, 500)
  }
}

function randomSeries() {
  var arr = []
  for (var i = 0; i < 6; i++) {
    arr.push(Math.floor(Math.random() * 100))
  }

  return arr
}
